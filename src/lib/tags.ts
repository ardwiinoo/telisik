/** Reads "v=DKIM1; k=rsa; p=...", the form of DKIM, DMARC and BIMI records. */
export const readTags = (record: string) =>
  new Map(record.split(";").filter((tag) => tag.trim()).map((tag) => {
    const [name, ...value] = tag.split("=");
    return [name.trim().toLowerCase(), value.join("=").trim()] as const;
  }));
