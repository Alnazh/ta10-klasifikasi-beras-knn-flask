const SVG_NS = "http://www.w3.org/2000/svg";

function create(tag, attrs = {}, ...children) {
  const isSvg = tag.startsWith("svg:");
  const node = isSvg
    ? document.createElementNS(SVG_NS, tag.slice(4))
    : document.createElement(tag);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
  children.flat().forEach((child) => {
    if (child === null || child === undefined || child === false) return;
    node.append(child instanceof Node ? child : document.createTextNode(child));
  });
  return node;
}

function formatNumber(value, digits = 2) {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: digits }).format(value);
}

function formatPercent(value, digits = 2) {
  return `${formatNumber(value * 100, digits)}%`;
}
