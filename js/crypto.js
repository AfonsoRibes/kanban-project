// crypto.js — Função utilitária para gerar hash SHA-256

/**
 * Gera um hash SHA-256 em formato hex.
 * @param {string} texto - Texto a ser convertido em hash.
 * @returns {Promise<string>} - Hash gerado em hexadecimal.
 */
async function gerarHash(texto) {
  try {
    const encoder = new TextEncoder();
    const data = encoder.encode(texto);

    const hashBuffer = await crypto.subtle.digest("SHA-256", data);

    return Array.from(new Uint8Array(hashBuffer))
      .map(byte => byte.toString(16).padStart(2, "0"))
      .join("");

  } catch (err) {
    console.error("Erro ao gerar hash:", err);
    return null; // evita quebra do fluxo em caso de erro
  }
}
