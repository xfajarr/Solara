import { Buffer } from "buffer";
import { getRandomValues } from "expo-crypto";

const LOCALE = "en-US";

const scope = globalThis as unknown as { Buffer?: typeof Buffer; crypto?: Partial<Crypto>; navigator?: { language?: string } };

scope.Buffer ??= Buffer;

if (!scope.crypto) scope.crypto = {};
if (!scope.crypto.getRandomValues) scope.crypto.getRandomValues = getRandomValues as Crypto["getRandomValues"];

if (!scope.navigator) scope.navigator = {};
if (!scope.navigator.language) scope.navigator.language = LOCALE;

if (!Intl.NumberFormat.prototype.formatToParts) {
  Intl.NumberFormat.prototype.formatToParts = function (value) {
    const [integer, fraction] = this.format(value as number).split(".");
    const parts: Intl.NumberFormatPart[] = [{ type: "integer", value: integer }];
    return fraction === undefined ? parts : [...parts, { type: "decimal", value: "." }, { type: "fraction", value: fraction }];
  };
}
