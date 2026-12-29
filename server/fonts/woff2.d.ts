/** A file that becomes part of the server's bundle, for the server does not know its own folder. */
declare module "*.woff2" {
  const bytes: Uint8Array;
  export default bytes;
}
