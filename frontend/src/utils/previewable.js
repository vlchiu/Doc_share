const previewableTypes = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "text/plain",
]);

export function canPreviewDocument(fileType) {
  return previewableTypes.has(fileType);
}
