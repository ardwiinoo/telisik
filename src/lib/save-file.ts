/** Offers data made in the browser as a download. */
export function saveFile(data: Blob, name: string) {
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

/** "holiday.photo.jpg" becomes "holiday.photo". */
export const withoutEnding = (name: string) => name.replace(/(?<=.)\.[^.]*$/, "");
