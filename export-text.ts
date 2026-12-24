export function safeExportText(value: string) {
  return value.split(/\r\n|[\r\n\u0085\u2028\u2029]/u)
    .map(line => line.replace(/\p{Cc}/gu, " "))
    .map(line => /^[\s\p{Cf}]*[=+@-]/u.test(line) ? `'${line}` : line)
    .join("\n")
}

export function safeDownloadName(value: string) {
  return value.replace(/[\p{Cc}\p{Cf}/\\]/gu, "").trim() || "briefready-export.txt"
}
