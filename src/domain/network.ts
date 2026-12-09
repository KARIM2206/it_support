function parseIPv4Octets(ip: string): [number, number, number, number] | null {
  const trimmed = ip.trim();
  const parts = trimmed.split(".");
  if (parts.length !== 4) return null;

  const nums: number[] = [];
  for (const part of parts) {
    if (!/^(0|[1-9]\d{0,2})$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    nums.push(n);
  }
  return nums as [number, number, number, number];
}

export function isValidIPv4(ip: string): boolean {
  return parseIPv4Octets(ip) !== null;
}

export function isPrivateIPv4(ip: string): boolean {
  const octets = parseIPv4Octets(ip);
  if (!octets) return false;
  const [a, b] = octets;
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

export function isApipaIPv4(ip: string): boolean {
  const octets = parseIPv4Octets(ip);
  if (!octets) return false;
  return octets[0] === 169 && octets[1] === 254;
}

export function normalizeMac(input: string): string | null {
  const trimmed = input.trim();
  const patterns = [
    /^([0-9a-fA-F]{2}:){5}[0-9a-fA-F]{2}$/,
    /^([0-9a-fA-F]{2}-){5}[0-9a-fA-F]{2}$/,
    /^([0-9a-fA-F]{4}\.){2}[0-9a-fA-F]{4}$/,
    /^[0-9a-fA-F]{12}$/,
  ];

  if (!patterns.some((re) => re.test(trimmed))) {
    return null;
  }

  const hex = trimmed.replace(/[:.-]/g, "").toUpperCase();
  const pairs = hex.match(/.{2}/g);
  return pairs ? pairs.join(":") : null;
}

export function isValidMac(input: string): boolean {
  return normalizeMac(input) !== null;
}
