/**
 * Réduit une photo dans le navigateur avant l'envoi.
 *
 * Une photo d'Android pèse souvent 3 à 6 Mo (12 Mpx et plus) : trop lourd pour le réseau mobile
 * et au-delà des limites du serveur. On la redimensionne à `maxDimension` px sur son plus grand côté
 * et on la réencode en JPEG, ce qui donne quelques centaines de Ko sans perte visible sur la boutique.
 *
 * En cas d'échec (format que le navigateur ne sait pas décoder…), on renvoie le fichier d'origine :
 * la validation habituelle (type, taille) s'applique alors.
 */
const SMALL_ENOUGH_BYTES = 1024 * 1024; // en dessous de 1 Mo, on envoie tel quel

export async function compressImage(
  file: File,
  { maxDimension = 1600, quality = 0.82 }: { maxDimension?: number; quality?: number } = {},
): Promise<File> {
  if (file.size <= SMALL_ENOUGH_BYTES) return file;

  try {
    // "from-image" : applique la rotation EXIF (sinon les photos prises en portrait arrivent couchées).
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    // Fond blanc : un PNG transparent ne devient pas noir en JPEG.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    if (!blob || blob.size >= file.size) return file;

    const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], name, { type: "image/jpeg", lastModified: Date.now() });
  } catch {
    return file;
  }
}
