const SCRIPT_SRC_EXTERNAL =
  /<script\b[^>]*?\ssrc\s*=\s*(?:"(?:https?:)?\/\/[^"]*"|'(?:https?:)?\/\/[^']*'|(?:https?:)?\/\/[^\s>]*)[^>]*>/i;

const LINK_HREF_EXTERNAL =
  /<link\b[^>]*?\shref\s*=\s*(?:"(?:https?:)?\/\/[^"]*"|'(?:https?:)?\/\/[^']*'|(?:https?:)?\/\/[^\s>]*)[^>]*>/i;

const INDEX_FILE = "index.html";

export function findExternalAsset(html) {
  const scriptMatch = html.match(SCRIPT_SRC_EXTERNAL);
  if (scriptMatch) return scriptMatch[0];

  const linkMatch = html.match(LINK_HREF_EXTERNAL);
  return linkMatch ? linkMatch[0] : null;
}

export function findUnexpectedDistFiles(files) {
  return files.filter((file) => file !== INDEX_FILE);
}
