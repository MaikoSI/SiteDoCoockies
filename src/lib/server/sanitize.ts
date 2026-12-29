/**
 * Limpa texto digitado pelo cliente antes de ir para o template do WhatsApp.
 * A Meta recusa parâmetro com quebra de linha, tab ou vários espaços seguidos, e não queremos que
 * alguém "quebre" a mensagem da dona com caracteres de controle ou marcações.
 */
export function sanitizeTemplateParam(value: string | null | undefined, max = 300): string {
  const cleaned = (value ?? "")
    .normalize("NFC")
    // remove caracteres de controle e invisíveis (inclui \n, \t, zero-width, bidi)
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, " ")
    // remove marcações de variável de template e de formatação do WhatsApp
    .replace(/[{}*_~`]/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  const cut = cleaned.length > max ? `${cleaned.slice(0, max - 1).trimEnd()}…` : cleaned;
  return cut || "-";
}
