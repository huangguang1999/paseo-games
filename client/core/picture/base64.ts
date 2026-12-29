const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/** The older phone engine has no `btoa`. */
export function base64Of(bytes: ArrayLike<number>): string {
  let text = "";
  for (let at = 0; at < bytes.length; at += 3) {
    const three = (bytes[at]! << 16) | ((bytes[at + 1] ?? 0) << 8) | (bytes[at + 2] ?? 0);
    text += LETTERS[three >> 18]! + LETTERS[(three >> 12) & 63]!
      + (at + 1 < bytes.length ? LETTERS[(three >> 6) & 63]! : "=") + (at + 2 < bytes.length ? LETTERS[three & 63]! : "=");
  }
  return text;
}
