/**
 * Utility to extract GPS coordinates from MP4/MOV video files.
 * Scans ISO Base Media File Format (BMFF) atoms and performs fallback regex pattern matching
 * for ISO-6709 coordinates (e.g. +37.7749-122.4194+015.00/).
 */
export const extractVideoGPS = async (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    // Read up to 100MB or the entire file size. moov atom can be at the beginning or end of the file.
    const slice = file.slice(0, Math.min(file.size, 100 * 1024 * 1024));

    reader.onload = function(e) {
      const buffer = e.target.result;
      const dataView = new DataView(buffer);
      const length = buffer.byteLength;

      // Helper to decode string from buffer
      const getString = (offset, len) => {
        let str = '';
        for (let i = 0; i < len; i++) {
          if (offset + i < length) {
            str += String.fromCharCode(dataView.getUint8(offset + i));
          }
        }
        return str;
      };

      // Strategy 1: Parse MP4 atoms looking for ©xyz or xyz 
      try {
        let offset = 0;
        while (offset < length - 8) {
          const size = dataView.getUint32(offset);
          const type = getString(offset + 4, 4);

          if (size === 0) break;

          // If it's a container atom, step inside
          if (type === 'moov' || type === 'udta' || type === 'meta' || type === 'ilst') {
            offset += 8;
            // meta atom has 4 byte flags
            if (type === 'meta') offset += 4;
            continue;
          }

          // If it's ©xyz or xyz atom
          if (type === '©xyz' || type === 'xyz ') {
            const dataSize = size - 8;
            const content = getString(offset + 8, dataSize);
            // Content contains ISO-6709 string, e.g. +37.7749-122.4194+015.00/
            const match = content.match(/([+-]\d{1,3}\.\d{3,})([+-]\d{1,3}\.\d{3,})/);
            if (match) {
              const lat = parseFloat(match[1]);
              const lng = parseFloat(match[2]);
              if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
                resolve({ latitude: lat, longitude: lng });
                return;
              }
            }
          }

          offset += size;
        }
      } catch (err) {
        console.warn('Atom parsing failed, falling back to regex scan', err);
      }

      // Strategy 2: Fallback regex scan over the buffer for ISO-6709 strings
      try {
        const chunkSize = 1024 * 1024; // 1MB chunks
        const uint8 = new Uint8Array(buffer);

        for (let i = 0; i < length; i += chunkSize) {
          const chunk = uint8.subarray(i, Math.min(i + chunkSize, length));
          let str = '';
          for (let j = 0; j < chunk.length; j++) {
            str += String.fromCharCode(chunk[j]);
          }

          // Search for ©xyz, xyz , or QuickTime ISO6709 location tags followed by coordinate pattern
          // or match ISO6709 coordinate pattern directly
          const regexes = [
            /(?:©xyz|xyz |ISO6709).{0,30}?([+-]\d{1,3}\.\d{3,})([+-]\d{1,3}\.\d{3,})/,
            /([+-]\d{2,3}\.\d{4,})([+-]\d{2,3}\.\d{4,})/
          ];

          for (let reg of regexes) {
            const match = str.match(reg);
            if (match) {
              const possibleLat = parseFloat(match[1]);
              const possibleLng = parseFloat(match[2]);
              if (!isNaN(possibleLat) && !isNaN(possibleLng) && possibleLat >= -90 && possibleLat <= 90 && possibleLng >= -180 && possibleLng <= 180) {
                resolve({ latitude: possibleLat, longitude: possibleLng });
                return;
              }
            }
          }
        }
      } catch (err) {
        console.warn('Regex scan failed', err);
      }

      resolve(null); // No GPS found
    };

    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(slice);
  });
};
