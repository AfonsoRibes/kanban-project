// register.js — Suporte completo a múltiplos usuários

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("registerForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const userInput = document.getElementById("regUser");
    const passInput = document.getElementById("regPass");

    if (!userInput || !passInput) {
      alert("Erro interno: Campos de cadastro não encontrados.");
      return;
    }

    const user = userInput.value.trim();
    const pass = passInput.value.trim();

    if (!user || !pass) {
      alert("Preencha usuário e senha!");
      return;
    }

    // Carrega lista completa de usuários
    let users = JSON.parse(localStorage.getItem("usuariosSistema") || "[]");

    // Verifica duplicidade
    if (users.some(u => u.user === user)) {
      alert("Usuário já existe! Escolha outro nome.");
      return;
    }

    // Gera hash seguro
    const hash = await gerarHash(pass);

    if (!hash) {
      alert("Erro ao gerar hash da senha! Tente novamente.");
      return;
    }

    // Salva novo usuário
    users.push({ user, pass: hash });
    localStorage.setItem("usuariosSistema", JSON.stringify(users));

    alert("Conta criada com sucesso! Faça login.");
    window.location.href = "login.html";
  });
});
