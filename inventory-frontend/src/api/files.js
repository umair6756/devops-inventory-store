import api from './axios';
export const uploadImage = (folder, file) => {
  const fd = new FormData(); fd.append('image', file);
  return api.post(`/api/files/upload/image/${folder}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
};
export const uploadImages = (folder, files) => {
  const fd = new FormData(); files.forEach(f => fd.append('images', f));
  return api.post(`/api/files/upload/images/${folder}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
};
