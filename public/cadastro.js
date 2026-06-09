const cadastro = document.getElementById("formCadastro");

cadastro.addEventListener("submit", async(e)=>{

    e.preventDefault();

    const nome = document.getElementById("nome").value;
    const email = document.getElementById("email").value;
    const senha = document.getElementById("senha").value;

    const resposta = await fetch("/cadastro",{

        method:"POST",

        headers:{
            "Content-Type":"application/json"
        },

        body:JSON.stringify({nome,email,senha})

    });

    const dados = await resposta.json();

    document.getElementById("mensagem").innerHTML = dados.mensagem;

    if(dados.sucesso){

        setTimeout(()=>{
            window.location.href = "login.html";
        },2000);

    }

});