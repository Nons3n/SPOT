import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

const MAX_SIDE = 2048;

/** Achica la foto y la convierte a JPG, para gastar menos datos al enviarla. */
export async function preparePhoto(uri: string) {
  const context = ImageManipulator.manipulate(uri, {
    maxWidth: MAX_SIDE,
    maxHeight: MAX_SIDE,
  });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ compress: 0.85, format: SaveFormat.JPEG });
  return new File(saved.uri);
}
