export function getMockupImageUrl(url, type, width = 1600) {
  if (!url || type === 'SVG') return url ?? '';

  try {
    const parsedUrl = new URL(url);
    const uploadMarker = '/image/upload/';
    const markerIndex = parsedUrl.pathname.indexOf(uploadMarker);
    if (
      parsedUrl.protocol !== 'https:' ||
      parsedUrl.hostname !== 'res.cloudinary.com' ||
      markerIndex < 0
    ) {
      return url;
    }
    const prefix = parsedUrl.pathname.slice(0, markerIndex + uploadMarker.length);
    const assetPath = parsedUrl.pathname.slice(markerIndex + uploadMarker.length);
    parsedUrl.pathname = `${prefix}f_auto,q_auto,w_${width},c_limit/${assetPath}`;
    return parsedUrl.toString();
  } catch {
    return url;
  }
}
