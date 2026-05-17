import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { uploadEvidence } from '../api';
import GlassCard from '../components/GlassCard';
import PageHeader from '../components/PageHeader';
import exifr from 'exifr';
import Webcam from 'react-webcam';
import { extractVideoGPS } from '../utils/videoGps';

const Capture = () => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [location, setLocation] = useState(null);
  const [locError, setLocError] = useState('');
  const [captureMode, setCaptureMode] = useState('upload'); // 'upload' or 'camera'
  const [cameraMode, setCameraMode] = useState('photo'); // 'photo' or 'video'
  const [isRecording, setIsRecording] = useState(false);
  const [cameraPermission, setCameraPermission] = useState(null);
  const webcamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  
  // Removed manual title/description state
  const [category, setCategory] = useState('Casual');
  const [severity, setSeverity] = useState('Low');
  const [visibility, setVisibility] = useState('public');
  const [locationPrivacy, setLocationPrivacy] = useState('exact');
  const [address, setAddress] = useState('');
  const [geocodeData, setGeocodeData] = useState(null);

  // Auto-set visibility for casual events
  useEffect(() => {
    if (['College', 'Casual', 'Event'].includes(category)) {
      setVisibility('public');
    }
  }, [category]);

  const [loading, setLoading] = useState(false);
  const [successData, setSuccessData] = useState(null);

  const fileInputRef = useRef();
  const navigate = useNavigate();

  const handleFileChange = async (e) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      const objUrl = URL.createObjectURL(selectedFile);
      setPreview(objUrl);
      
      try {
        if (selectedFile.type.startsWith('video/')) {
          const gps = await extractVideoGPS(selectedFile);
          if (gps && gps.latitude && gps.longitude) {
            setLocation({
              lat: gps.latitude,
              lng: gps.longitude,
              acc: 10 // Estimated accuracy for video GPS
            });
            setLocError('');
            toast.success('GPS coordinates extracted from video metadata!');
          } else {
            toast.info('No GPS metadata found in video. Acquiring current location...');
            getLocation();
          }
        } else {
          try {
            const exifData = await exifr.gps(selectedFile);
            if (exifData && exifData.latitude && exifData.longitude) {
              setLocation({
                lat: exifData.latitude,
                lng: exifData.longitude,
                acc: 5 // EXIF GPS is usually high accuracy
              });
              setLocError('');
              toast.success('GPS coordinates extracted from photo EXIF!');
            } else {
              toast.info('No GPS metadata found in photo. Acquiring current location...');
              getLocation();
            }
          } catch (exifErr) {
            toast.info('Could not parse EXIF. Acquiring current location...');
            getLocation();
          }
        }
      } catch (err) {
        console.error('Error reading metadata:', err);
        getLocation();
      }
    }
  };

  const captureFromCamera = useCallback(() => {
    const video = webcamRef.current?.video;
    if (!video) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');

    // Draw video frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Draw Watermark Overlay
    if (location) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillRect(20, canvas.height - 120, 500, 100);

      ctx.fillStyle = '#00d4ff'; // primary-cyan
      ctx.font = 'bold 18px monospace';
      ctx.fillText(`GEO-VERIFIED EVIDENCE`, 40, canvas.height - 90);
      
      ctx.fillStyle = 'white';
      ctx.font = '16px monospace';
      ctx.fillText(`Lat: ${location.lat.toFixed(6)}° Lng: ${location.lng.toFixed(6)}°`, 40, canvas.height - 65);
      ctx.fillText(`${new Date().toLocaleString()}`, 40, canvas.height - 40);
    }

    const imageSrc = canvas.toDataURL('image/jpeg', 0.9);
    
    // Convert base64 to File object
    fetch(imageSrc)
      .then(res => res.blob())
      .then(blob => {
        const newFile = new File([blob], "capture.jpg", { type: "image/jpeg" });
        setFile(newFile);
        setPreview(imageSrc);
        setCaptureMode('upload'); // Switch back to preview view
      });
  }, [webcamRef, location, geocodeData]);

  const handleDataAvailable = useCallback(({ data }) => {
    if (data.size > 0) {
      recordedChunksRef.current.push(data);
    }
  }, []);

  const startRecording = useCallback(() => {
    const video = webcamRef.current?.video;
    if (!video) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');

    let animationFrameId;

    const drawFrame = () => {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Draw Watermark Overlay
      if (location) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(20, canvas.height - 120, 500, 100);

        ctx.fillStyle = '#00d4ff'; // primary-cyan
        ctx.font = 'bold 18px monospace';
        ctx.fillText(`GEO-VERIFIED EVIDENCE`, 40, canvas.height - 90);
        
        ctx.fillStyle = 'white';
        ctx.font = '16px monospace';
        ctx.fillText(`Lat: ${location.lat.toFixed(6)}° Lng: ${location.lng.toFixed(6)}°`, 40, canvas.height - 65);
        ctx.fillText(`${new Date().toLocaleString()}`, 40, canvas.height - 40);
      }

      animationFrameId = requestAnimationFrame(drawFrame);
    };

    drawFrame();
    webcamRef.current.animationFrameId = animationFrameId;

    const canvasStream = canvas.captureStream(30);

    recordedChunksRef.current = [];
    setIsRecording(true);
    mediaRecorderRef.current = new MediaRecorder(canvasStream, {
      mimeType: "video/webm"
    });
    mediaRecorderRef.current.addEventListener("dataavailable", handleDataAvailable);
    mediaRecorderRef.current.start();
  }, [webcamRef, handleDataAvailable, location, geocodeData]);

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current.stop();
    setIsRecording(false);
    
    if (webcamRef.current?.animationFrameId) {
      cancelAnimationFrame(webcamRef.current.animationFrameId);
    }
    
    mediaRecorderRef.current.onstop = () => {
      if (recordedChunksRef.current.length) {
        const blob = new Blob(recordedChunksRef.current, {
          type: "video/webm"
        });
        const newFile = new File([blob], "capture.webm", { type: "video/webm" });
        setFile(newFile);
        setPreview(URL.createObjectURL(blob));
        setCaptureMode('upload');
      }
    };
  }, [mediaRecorderRef]);

  const getLocation = useCallback(() => {
    setLocError('');
    if (!navigator.geolocation) {
      setLocError('Geolocation is not supported by your browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          acc: pos.coords.accuracy
        });
      },
      (err) => {
        setLocError('Unable to retrieve your location. Ensure permissions are granted.');
      },
      { enableHighAccuracy: true }
    );
  }, []);

  useEffect(() => {
    if (captureMode === 'camera' && !location) {
      getLocation();
    }
  }, [captureMode, location, getLocation]);

  useEffect(() => {
    if (location) {
      const fetchAddress = async () => {
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${location.lat}&lon=${location.lng}&zoom=18&addressdetails=1`);
          const data = await res.json();
          if (data && data.address) {
            const city = data.address.city || data.address.town || data.address.village || data.address.county || '';
            const state = data.address.state || '';
            const country = data.address.country || '';
            const street = data.address.road || '';
            const neighbourhood = data.address.neighbourhood || data.address.suburb || '';
            const postcode = data.address.postcode || '';
            
            const title = [city, state, country].filter(Boolean).join(', ');
            const fullAddress = [data.address.house_number, street, neighbourhood, city, state, postcode, country].filter(Boolean).join(', ');
            
            setGeocodeData({ title, fullAddress });
            setAddress(fullAddress);
          }
        } catch (error) {
          console.error('Reverse geocoding failed', error);
        }
      };
      fetchAddress();
    }
  }, [location]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return toast.error('Please select a file to capture.');
    if (!location) return toast.error('GPS Location is required to generate a Proof Capsule.');

    setLoading(true);
    const formData = new FormData();
    formData.append('media', file);
    formData.append('title', geocodeData ? `Geo-Evidence: ${geocodeData.title}` : `Geo-Evidence: ${new Date().toLocaleString()}`);
    formData.append('category', category);
    formData.append('severity', severity);
    formData.append('visibility', visibility);
    formData.append('locationPrivacy', locationPrivacy);
    formData.append('latitude', location.lat);
    formData.append('longitude', location.lng);
    formData.append('gpsAccuracy', location.acc);
    if (address) formData.append('address', address);

    try {
      await uploadEvidence(formData);
      toast.success('Evidence secured! Redirecting to map...');
      setTimeout(() => navigate('/map'), 1500);
    } catch (error) {
      console.error(error);
      toast.error('Failed to secure evidence');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto pb-24">
      <PageHeader 
        title="Capture Evidence" 
        description="Initialize a new Proof Capsule. Follow the three steps to ensure cryptographic validity."
      />
      
      <form onSubmit={handleSubmit} className="space-y-8 mt-10 relative">
        <div className="absolute left-[27px] top-10 bottom-10 w-0.5 bg-gray-800 -z-10 hidden md:block"></div>

        {/* Step 1: Media */}
        <div className="relative">
          <div className="hidden md:flex absolute -left-10 top-6 w-10 h-0.5 bg-gray-800 -z-10"></div>
          <GlassCard className="border-l-4 border-l-primary-cyan relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary-cyan/5 rounded-full blur-[40px] -z-10 pointer-events-none"></div>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-primary-cyan/10 border border-primary-cyan/30 text-primary-cyan flex items-center justify-center font-bold font-heading shadow-[0_0_10px_rgba(0,212,255,0.2)]">1</div>
                <div>
                  <h3 className="text-xl font-bold text-white tracking-wide">Media Capture</h3>
                  <p className="text-xs text-gray-400">Select photo or use live camera</p>
                </div>
              </div>
              
              {!preview && (
                <div className="flex bg-gray-900 rounded-lg p-1 border border-gray-700/50">
                  <button 
                    type="button"
                    onClick={() => setCaptureMode('upload')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${captureMode === 'upload' ? 'bg-primary-cyan/20 text-primary-cyan' : 'text-gray-400 hover:text-white'}`}
                  >
                    UPLOAD
                  </button>
                  <button 
                    type="button"
                    onClick={() => setCaptureMode('camera')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${captureMode === 'camera' ? 'bg-primary-cyan/20 text-primary-cyan' : 'text-gray-400 hover:text-white'}`}
                  >
                    CAMERA
                  </button>
                </div>
              )}
            </div>
            
            {!preview ? (
              captureMode === 'upload' ? (
                <div 
                  className="border-2 border-dashed border-gray-700 bg-gray-900/50 rounded-xl p-12 text-center cursor-pointer hover:border-primary-cyan hover:bg-primary-cyan/5 transition-all group"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="w-16 h-16 rounded-full bg-gray-800 text-gray-400 group-hover:text-primary-cyan group-hover:bg-primary-cyan/10 flex items-center justify-center mx-auto mb-4 transition-all">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  </div>
                  <p className="text-gray-300 font-medium">Click to initialize upload sequence</p>
                  <p className="text-gray-500 text-sm mt-2">Supports high-res JPG, PNG, MP4, MOV</p>
                  <p className="text-primary-cyan/70 text-xs mt-2 italic">Photo EXIF & Video Geotags will be automatically extracted</p>
                </div>
              ) : (
                <div className="relative rounded-xl overflow-hidden border border-gray-700 bg-black flex flex-col items-center">
                  <Webcam
                    audio={false}
                    ref={webcamRef}
                    screenshotFormat="image/jpeg"
                    videoConstraints={{ facingMode: "environment" }}
                    className="w-full max-h-[400px] object-cover"
                    onUserMedia={() => setCameraPermission(true)}
                    onUserMediaError={() => setCameraPermission(false)}
                  />
                  
                  {/* GPS Overlay */}
                  {location && (
                    <div className="absolute bottom-28 left-2 right-2 md:left-1/2 md:-translate-x-1/2 md:w-[600px] bg-black/60 backdrop-blur-md border border-white/20 rounded-xl p-3 flex gap-3 shadow-2xl">
                      {/* Map Snapshot */}
                      <div className="w-24 h-24 rounded-lg overflow-hidden shrink-0 relative bg-gray-800">
                        <img 
                          src={`https://static-maps.yandex.ru/1.x/?ll=${location.lng},${location.lat}&z=15&l=map&pt=${location.lng},${location.lat},pm2rdm`} 
                          alt="Map" 
                          className="w-full h-full object-cover"
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                      </div>
                      
                      {/* Details */}
                      <div className="flex-1 min-w-0 text-white flex flex-col justify-center">
                        <h4 className="font-bold text-sm truncate">{geocodeData ? geocodeData.title : 'Acquiring Address...'}</h4>
                        
                        <p className="text-[10px] text-gray-300 mt-1 leading-tight line-clamp-2">
                          {geocodeData ? geocodeData.fullAddress : '...'}
                        </p>
                        
                        <div className="mt-2 text-[10px] text-gray-400 font-mono space-y-0.5">
                          <p>Lat {location.lat.toFixed(6)}° Long {location.lng.toFixed(6)}°</p>
                          <p>{new Date().toLocaleString('en-US', { weekday: 'long', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short' })}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {!location && (
                    <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md border border-amber-500/30 px-3 py-1.5 rounded-md text-xs font-mono text-amber-500 shadow-lg flex items-center gap-2">
                      <svg className="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      ACQUIRING GPS...
                    </div>
                  )}

                  <div className="absolute top-4 right-4 flex gap-2">
                    <button 
                      type="button"
                      onClick={() => setCameraMode('photo')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${cameraMode === 'photo' ? 'bg-primary-cyan text-black shadow-[0_0_10px_rgba(0,212,255,0.5)]' : 'bg-black/60 text-white backdrop-blur-md border border-white/20'}`}
                    >
                      PHOTO
                    </button>
                    <button 
                      type="button"
                      onClick={() => setCameraMode('video')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${cameraMode === 'video' ? 'bg-danger-red text-white shadow-[0_0_10px_rgba(255,0,0,0.5)]' : 'bg-black/60 text-white backdrop-blur-md border border-white/20'}`}
                    >
                      VIDEO
                    </button>
                  </div>
                  
                  {isRecording && (
                    <div className="absolute top-16 right-4 flex items-center gap-2 text-danger-red font-bold animate-pulse bg-black/50 px-3 py-1 rounded-full backdrop-blur-sm">
                      <div className="w-2.5 h-2.5 rounded-full bg-danger-red"></div>
                      REC
                    </div>
                  )}

                  <div className="absolute bottom-4 left-0 right-0 flex justify-center">
                    {cameraMode === 'photo' ? (
                      <button 
                        type="button" 
                        onClick={captureFromCamera}
                        className="w-16 h-16 rounded-full border-4 border-white/50 bg-white hover:bg-gray-200 hover:scale-105 transition-all shadow-[0_0_20px_rgba(255,255,255,0.3)] flex items-center justify-center group"
                      >
                        <div className="w-12 h-12 rounded-full border border-gray-400 group-hover:border-gray-500"></div>
                      </button>
                    ) : (
                      <button 
                        type="button" 
                        onClick={isRecording ? stopRecording : startRecording}
                        className={`w-16 h-16 rounded-full border-4 transition-all flex items-center justify-center group hover:scale-105 ${isRecording ? 'border-danger-red/50 bg-white/20' : 'border-danger-red/50 bg-danger-red shadow-[0_0_20px_rgba(255,0,0,0.3)]'}`}
                      >
                        {isRecording ? (
                          <div className="w-6 h-6 rounded-sm bg-danger-red"></div>
                        ) : (
                          <div className="w-12 h-12 rounded-full border border-red-800"></div>
                        )}
                      </button>
                    )}
                  </div>
                  
                  {cameraPermission === false && (
                    <div className="absolute inset-0 bg-gray-900 flex flex-col items-center justify-center p-6 text-center">
                      <svg className="w-12 h-12 text-danger-red mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                      <p className="text-white font-bold mb-2">Camera Access Denied</p>
                      <p className="text-gray-400 text-sm">Please allow camera permissions in your browser to use the live viewfinder.</p>
                      <button type="button" onClick={() => setCaptureMode('upload')} className="mt-4 text-primary-cyan text-sm font-bold hover:underline">Switch to Upload</button>
                    </div>
                  )}
                </div>
              )
            ) : (
              <div className="relative group rounded-xl overflow-hidden border border-gray-700/50">
                {file?.type.startsWith('video/') ? (
                  <video src={preview} controls className="w-full bg-black object-contain max-h-[400px]" />
                ) : (
                  <img src={preview} alt="Preview" className="w-full object-cover max-h-[400px]" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-gray-900/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-4">
                  <div className="text-xs font-mono text-gray-300">File attached</div>
                  <button 
                    type="button"
                    onClick={() => { setFile(null); setPreview(null); }}
                    className="bg-danger-red/90 text-white px-3 py-1.5 rounded text-sm font-medium hover:bg-danger-red transition-colors flex items-center gap-1"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    Discard
                  </button>
                </div>
              </div>
            )}
            <input 
              type="file" 
              accept="image/*,video/*" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileChange}
            />
          </GlassCard>
        </div>

        {/* Step 2: Location */}
        <div className="relative">
          <div className="hidden md:flex absolute -left-10 top-6 w-10 h-0.5 bg-gray-800 -z-10"></div>
          <GlassCard className="border-l-4 border-l-accent-green relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-accent-green/5 rounded-full blur-[40px] -z-10 pointer-events-none"></div>
            <div className="flex items-center gap-4 mb-6">
              <div className="w-10 h-10 rounded-xl bg-accent-green/10 border border-accent-green/30 text-accent-green flex items-center justify-center font-bold font-heading shadow-[0_0_10px_rgba(0,255,136,0.2)]">2</div>
              <div>
                <h3 className="text-xl font-bold text-white tracking-wide">GPS Verification</h3>
                <p className="text-xs text-gray-400">Lock high-accuracy geospatial data</p>
              </div>
            </div>
            
            {!location ? (
              <div className="text-center p-8 border border-gray-700/50 rounded-xl bg-gray-900/50">
                <button type="button" onClick={getLocation} className="btn-secondary w-full max-w-xs py-3 border-accent-green text-accent-green hover:bg-accent-green/10">
                  <div className="flex items-center justify-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    Acquire Satellite Lock
                  </div>
                </button>
                {locError && (
                  <div className="mt-4 bg-danger-red/10 border border-danger-red/30 text-danger-red text-sm p-3 rounded flex items-start gap-2 max-w-xs mx-auto">
                    <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    {locError}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-gray-900/80 border border-accent-green/40 rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 relative overflow-hidden">
                <div className="absolute right-0 top-0 bottom-0 w-32 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 pointer-events-none"></div>
                <div>
                  <div className="grid grid-cols-2 gap-x-8 gap-y-2 mb-2">
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-bold">Latitude</p>
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-bold">Longitude</p>
                    <p className="text-primary-cyan font-mono text-sm tracking-wider">{location.lat.toFixed(6)}°</p>
                    <p className="text-primary-cyan font-mono text-sm tracking-wider">{location.lng.toFixed(6)}°</p>
                  </div>
                  <p className="text-xs text-gray-400 mt-3 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-accent-green animate-pulse"></span>
                    Accuracy radius: <span className="text-white">{location.acc.toFixed(1)} meters</span>
                  </p>
                </div>
                <div className="bg-accent-green/20 border border-accent-green/50 text-accent-green px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-[0_0_15px_rgba(0,255,136,0.2)]">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  LOCK ACQUIRED
                </div>
              </div>
            )}
          </GlassCard>
        </div>

        {/* Step 3: Details */}
        <div className="relative">
          <div className="hidden md:flex absolute -left-10 top-6 w-10 h-0.5 bg-gray-800 -z-10"></div>
          <GlassCard className="border-l-4 border-l-gray-400">
            <div className="flex items-center gap-4 mb-6 border-b border-gray-700/50 pb-4">
              <div className="w-10 h-10 rounded-xl bg-gray-800 border border-gray-600 text-gray-300 flex items-center justify-center font-bold font-heading">3</div>
              <div>
                <h3 className="text-xl font-bold text-white tracking-wide">Evidence Details</h3>
                <p className="text-xs text-gray-400">Provide context and set privacy rules</p>
              </div>
            </div>
            
            <div className="space-y-5">

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Classification</label>
                  <select value={category} onChange={e => setCategory(e.target.value)} className="input-field">
                    <optgroup label="Casual & Events">
                      {['Casual', 'College', 'Event'].map(c => <option key={c} value={c}>{c}</option>)}
                    </optgroup>
                    <optgroup label="Incidents & Evidence">
                      {['Road Accident', 'Road Damage', 'Fire', 'Flood', 'Unsafe Area', 'Field Inspection', 'Garbage Issue', 'Traffic Issue', 'Personal Safety', 'Other'].map(c => <option key={c} value={c}>{c}</option>)}
                    </optgroup>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Severity Level</label>
                  <select value={severity} onChange={e => setSeverity(e.target.value)} className="input-field">
                    {['Low', 'Medium', 'High', 'Critical'].map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-4 rounded-xl bg-gray-900 border border-gray-700/50">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1"><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg> Access Policy</label>
                  <select value={visibility} onChange={e => setVisibility(e.target.value)} className="input-field bg-gray-800">
                    <option value="private">Private (GeoVault Only)</option>
                    <option value="authority_only">Authority Only</option>
                    <option value="public">Publicly Visible</option>
                    <option value="anonymous_public">Anonymous Public</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1"><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg> Location Privacy</label>
                  <select value={locationPrivacy} onChange={e => setLocationPrivacy(e.target.value)} className="input-field bg-gray-800">
                    <option value="exact">Publish Exact Coordinates</option>
                    <option value="approximate">Fuzz to Neighborhood Level</option>
                    <option value="authority_only_exact">Exact to Authorities Only</option>
                    <option value="hidden">Hide Location Completely</option>
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Street Address / Landmark (Optional)</label>
                <input value={address} onChange={e => setAddress(e.target.value)} className="input-field" placeholder="Nearby recognizable structure..." />
              </div>
            </div>
          </GlassCard>
        </div>

        <button 
          type="submit" 
          disabled={loading || !file || !location} 
          className="btn-primary w-full py-5 text-xl font-bold tracking-wider mt-8 disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(0,212,255,0.2)]"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-3">
              <svg className="animate-spin h-6 w-6 text-gray-900" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              GENERATING PROOF CAPSULE...
            </span>
          ) : (
            'SECURE EVIDENCE NOW'
          )}
        </button>
      </form>
    </div>
  );
};

export default Capture;
