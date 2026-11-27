/**
 * Validação de dados no back-end. Cada regra devolve um código de erro
 * (ex.: REQUIRED, INVALID_EMAIL) que é traduzido em errors.js.
 */
const onlyDigits = (v) => String(v || '').replace(/\D/g, '');

function isEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v));
}

function isCPF(value) {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const calc = (len) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(cpf[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(cpf[9]) && calc(10) === Number(cpf[10]);
}

function isCNPJ(value) {
  const cnpj = onlyDigits(value);
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;
  const calc = (len) => {
    const weights = len === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = weights.reduce((acc, w, i) => acc + Number(cnpj[i]) * w, 0);
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(12) === Number(cnpj[12]) && calc(13) === Number(cnpj[13]);
}

const isCEP = (v) => onlyDigits(v).length === 8;

function isISODate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v))) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];

/**
 * Valida "body" conforme "schema" e devolve {data, errors}.
 * schema: { campo: { type, required, min, max, values, minLength, maxLength } }
 * types: string | email | cpf | cnpj | cep | uf | date | int | number | enum | bool | phone
 * Com partial=true (PATCH) só valida os campos enviados.
 */
function validate(schema, body = {}, { partial = false } = {}) {
  const errors = [];
  const data = {};

  for (const [field, rule] of Object.entries(schema)) {
    let value = body[field];
    const empty = value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

    if (empty) {
      if (rule.required && !partial) errors.push({ field, code: 'REQUIRED' });
      else if (!partial || field in body) data[field] = rule.default !== undefined && !partial ? rule.default : null;
      continue;
    }
    if (typeof value === 'string') value = value.trim();

    switch (rule.type) {
      case 'email':
        if (!isEmail(value)) { errors.push({ field, code: 'INVALID_EMAIL' }); continue; }
        value = value.toLowerCase();
        break;
      case 'cpf':
        if (!isCPF(value)) { errors.push({ field, code: 'INVALID_CPF' }); continue; }
        value = onlyDigits(value);
        break;
      case 'cnpj':
        if (!isCNPJ(value)) { errors.push({ field, code: 'INVALID_CNPJ' }); continue; }
        value = onlyDigits(value);
        break;
      case 'cep':
        if (!isCEP(value)) { errors.push({ field, code: 'INVALID_CEP' }); continue; }
        value = onlyDigits(value);
        break;
      case 'phone':
        if (onlyDigits(value).length < 10 || onlyDigits(value).length > 11) { errors.push({ field, code: 'INVALID_PHONE' }); continue; }
        value = onlyDigits(value);
        break;
      case 'uf':
        value = String(value).toUpperCase();
        if (!UFS.includes(value)) { errors.push({ field, code: 'INVALID_UF' }); continue; }
        break;
      case 'date':
        if (!isISODate(value)) { errors.push({ field, code: 'INVALID_DATE' }); continue; }
        if (rule.past && value > new Date().toISOString().slice(0, 10)) { errors.push({ field, code: 'DATE_IN_FUTURE' }); continue; }
        break;
      case 'int':
      case 'number': {
        const n = Number(String(value).replace(',', '.'));
        if (Number.isNaN(n) || (rule.type === 'int' && !Number.isInteger(n))) { errors.push({ field, code: rule.type === 'int' ? 'INVALID_INTEGER' : 'INVALID_NUMBER' }); continue; }
        if (rule.min !== undefined && n < rule.min) { errors.push({ field, code: 'MIN_VALUE', params: { min: rule.min } }); continue; }
        if (rule.max !== undefined && n > rule.max) { errors.push({ field, code: 'MAX_VALUE', params: { max: rule.max } }); continue; }
        value = n;
        break;
      }
      case 'enum':
        value = String(value).toUpperCase();
        if (!rule.values.includes(value)) { errors.push({ field, code: 'INVALID_OPTION' }); continue; }
        break;
      case 'bool':
        value = value === true || value === 1 || value === '1' || value === 'true' ? 1 : 0;
        break;
      case 'object':
        if (typeof value !== 'object' || Array.isArray(value)) { errors.push({ field, code: 'INVALID_LIST' }); continue; }
        break;
      case 'array':
        if (!Array.isArray(value)) { errors.push({ field, code: 'INVALID_LIST' }); continue; }
        if (rule.maxItems && value.length > rule.maxItems) { errors.push({ field, code: 'MAX_ITEMS', params: { max: rule.maxItems } }); continue; }
        break;
      default: // string
        value = String(value);
        if (rule.minLength && value.length < rule.minLength) { errors.push({ field, code: 'MIN_LENGTH', params: { min: rule.minLength } }); continue; }
        if (rule.maxLength && value.length > rule.maxLength) { errors.push({ field, code: 'MAX_LENGTH', params: { max: rule.maxLength } }); continue; }
    }
    data[field] = value;
  }
  return { data, errors };
}

module.exports = { validate, isEmail, isCPF, isCNPJ, isCEP, isISODate, onlyDigits, UFS };
