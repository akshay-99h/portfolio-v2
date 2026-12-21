export function downloadFile(content: Blob, name: string) {
  const link = document.createElement("a");
  const href = URL.createObjectURL(content);
  link.href = href;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser time to open the blob before releasing it.
  window.setTimeout(() => URL.revokeObjectURL(href), 30_000);
}
