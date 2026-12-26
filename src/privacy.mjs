// Pure validation; no browser, filesystem, network or device access.
export function isLocalImageDataUrl(value, demoDataUrl) {
  return typeof value === 'string' && value.length <= 14_000_000 &&
    (value === demoDataUrl || /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(value));
}
export function isImageSize(width, height) {
  return Number.isSafeInteger(width) && Number.isSafeInteger(height) && width > 0 && height > 0 && width * height <= 20_000_000;
}
export function isNormalizedRect(rect) {
  if (!rect || !['x','y','width','height'].every(k=>typeof rect[k]==='number' && Number.isFinite(rect[k]) && rect[k]>=0 && rect[k]<=1)) return false;
  return rect.width>0 && rect.height>0 && rect.x+rect.width<=1 && rect.y+rect.height<=1;
}
export function validateLocalProject(value, demoDataUrl) {
  if (!value || value.schemaVersion!==1 || !Array.isArray(value.annotations) || !Array.isArray(value.localText??[])) throw new Error('Invalid project schema');
  if (value.image && (!isImageSize(value.image.width,value.image.height) || !isLocalImageDataUrl(value.image.dataUrl,demoDataUrl))) throw new Error('Project image must be a bounded local raster or the exact synthetic demo image');
  if (!value.annotations.every(a=>a && typeof a.label==='string' && a.label.trim() && isNormalizedRect(a.rect))) throw new Error('Invalid annotation region');
  if (!(value.localText??[]).every(a=>a && typeof a.text==='string' && (a.rect===null || a.rect===undefined || isNormalizedRect(a.rect)))) throw new Error('Invalid local text region');
  return value;
}
export function reportRoute(method,path) {
  if(method!=='GET')return null;
  if(path==='/' || path==='/screen-explainer.html')return {name:'screen-explainer.html',type:'text/html;charset=utf-8'};
  if(path==='/synthetic-screen-project.json')return {name:'synthetic-screen-project.json',type:'application/json;charset=utf-8'};
  return null;
}
