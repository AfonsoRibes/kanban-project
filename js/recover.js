// recover.js — Recuperação simples de senha (simulada) para múltiplos usuários

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("recoverForm");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const input = document.getElementById("recUsuario");
    if (!input) {
      alert("Erro interno: campo de usuário não encontrado.");
      return;
    }

    const usuarioDigitado = input.value.trim();

    if (!usuarioDigitado) {
      alert("Digite seu usuário!");
      return;
    }

    // Carrega lista de usuários
    const users = JSON.parse(localStorage.getItem("usuariosSistema") || "[]");

    if (users.length === 0) {
      alert("Nenhuma conta cadastrada ainda!");
      return;
    }

    // Verifica se existe
    const existe = users.some(u => u.user === usuarioDigitado);

    if (!existe) {
      alert("Usuário não encontrado!");
      return;
    }

    // Apenas simulado, pois não há backend
    alert(
      "📨 Instruções de recuperação foram enviadas para o email cadastrado.\n(Obs: este é apenas um protótipo)"
    );

    window.location.href = "login.html";
  });
});
