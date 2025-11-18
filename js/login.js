// login.js — Autenticação com suporte a múltiplos usuários

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("loginForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const userInput = document.getElementById("loginUser");
    const passInput = document.getElementById("loginPass");

    if (!userInput || !passInput) {
      alert("Erro interno: campos de login não encontrados.");
      return;
    }

    const user = userInput.value.trim();
    const pass = passInput.value.trim();

    if (!user || !pass) {
      alert("Preencha usuário e senha!");
      return;
    }

    // Lista de usuários cadastrados
    const users = JSON.parse(localStorage.getItem("usuariosSistema") || "[]");

    if (users.length === 0) {
      alert("Nenhuma conta cadastrada!");
      return;
    }

    const hash = await gerarHash(pass);

    if (!hash) {
      alert("Erro ao criptografar senha. Tente novamente.");
      return;
    }

    // Verifica usuário e senha
    const encontrado = users.find(
      (u) => u.user === user && u.pass === hash
    );

    if (encontrado) {
      // Registrar sessão
      localStorage.setItem(
        "usuarioLogado",
        JSON.stringify({ user })
      );

      window.location.href = "index.html";
    } else {
      alert("Usuário ou senha incorretos!");
    }
  });
});
