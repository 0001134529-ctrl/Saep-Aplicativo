const usuario = localStorage.getItem("usuario");

document.getElementById("usuario").innerHTML =
"Usuário logado: " + usuario;

function logout(){

    localStorage.removeItem("usuario");

    window.location.href = "login.html";

}