const form = document.getElementById("formLogin");

form.addEventListener("submit", async (e) => {

    e.preventDefault();

    const email = document.getElementById("email").value;
    const senha = document.getElementById("senha").value;

    const resposta = await fetch("/login", {

        method:"POST",

        headers:{
            "Content-Type":"application/json"
        },

        body: JSON.stringify({email,senha})

    });

    const dados = await resposta.json();

    const mensagem = document.getElementById("mensagem");

    if(dados.sucesso){

        localStorage.setItem("usuario", dados.nome);

        mensagem.innerHTML = "Login realizado";

        setTimeout(()=>{
            window.location.href = "principal.html";
        },2000);

    }else{

        mensagem.innerHTML = dados.mensagem;

        setTimeout(()=>{
            window.location.href = "login.html";
        },2000);

    }

});