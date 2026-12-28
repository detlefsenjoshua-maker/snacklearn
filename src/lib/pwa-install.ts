export function isMacSafari(userAgent: string, standalone: boolean): boolean {
  const mac = /Macintosh|Mac OS X/.test(userAgent) && !/iPhone|iPad|iPod/.test(userAgent);
  const safari = /Safari/.test(userAgent) && !/Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS/.test(userAgent);
  return mac && safari && !standalone;
}
