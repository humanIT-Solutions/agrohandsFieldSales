/** A shop photo from the camera, small enough to send on a village connection. */
const MAX_PX = 1000;
const QUALITY = 0.6;

const pickFromCamera = () =>
  new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.capture = "environment";
    input.onchange = () => resolve(input.files?.[0] ? URL.createObjectURL(input.files[0]) : null);
    input.oncancel = () => resolve(null);
    input.click();
  });

const shrink = async (src) => {
  const image = new Image();
  image.src = src;
  await image.decode();
  const scale = Math.min(1, MAX_PX / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  URL.revokeObjectURL(src);
  return canvas.toDataURL("image/jpeg", QUALITY);
};

/** Resolves a JPEG data URL, or null when the person cancels. */
export const takePhoto = async () => {
  const src = await pickFromCamera();
  return src ? shrink(src) : null;
};
