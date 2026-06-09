document.addEventListener("DOMContentLoaded", function() {
    listarProdutos();
    // Vincula o evento de digitação na barra de pesquisa
    document.getElementById("pesquisaProduto").addEventListener("input", listarProdutos);
});

async function listarProdutos() {
    const resposta = await fetch("/produtos");
    const produtos = await resposta.json();

    // Captura o termo digitado na barra de pesquisa
    const termoPesquisa = document.getElementById("pesquisaProduto").value.toLowerCase().trim();

    let html = "";
    produtos.forEach(function (prod) {
        const nomeProd = prod.nome_produto.toLowerCase();
        const nomeCat = prod.nome_categoria.toLowerCase();

        // Filtra se o nome do produto ou da categoria possuir o termo digitado
        if (termoPesquisa === "" || nomeProd.includes(termoPesquisa) || nomeCat.includes(termoPesquisa)) {
            html += `
            <tr>
                <td>${prod.id_produto}</td>
                <td>${prod.nome_produto}</td>
                <td>${prod.nome_categoria}</td>
                <td>
                    <button onclick="editar(${prod.id_produto})" style="width: auto; padding: 8px 12px; margin-right: 5px; display: inline-block;">Editar</button>
                    <button onclick="excluirProduto(${prod.id_produto})" style="width: auto; padding: 8px 12px; display: inline-block; background: linear-gradient(135deg, #ef4444, #b91c1c);">Excluir</button>
                </td>
            </tr>
            `;
        }
    });

    document.getElementById("tabelaProdutos").innerHTML = html;
}

async function cadastrarProduto() {
    const nome_produto = document.getElementById("nomeProduto").value.trim();
    const id_categoria = document.getElementById("categoria").value;
    const quantidade_inicial = document.getElementById("quantidadeInicial").value;

    if (nome_produto === "") {
        alert("Digite o nome do produto");
        return;
    }
    
    if (quantidade_inicial === "" || quantidade_inicial < 0) {
        alert("Digite uma quantidade inicial válida");
        return;
    }

    const resposta = await fetch("/produtos", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            nome_produto,
            id_categoria,
            quantidade: parseInt(quantidade_inicial)
        })
    });

    const dados = await resposta.json();

    if (dados.sucesso) {
        alert(dados.mensagem);
        document.getElementById("nomeProduto").value = "";
        document.getElementById("quantidadeInicial").value = "0";
        listarProdutos();
    } else {
        alert("Erro ao cadastrar: " + dados.mensagem);
    }
}

async function excluirProduto(id) {
    const confirmar = confirm("Deseja realmente excluir este produto e todo o seu histórico de estoque?");
    if (!confirmar) return;

    // Faz a requisição de exclusão para o backend
    const resposta = await fetch(`/produtos/${id}`, { method: "DELETE" });
    const dados = await resposta.json();

    if (dados.sucesso) {
        alert(dados.mensagem); // Mensagem de sucesso vinda do servidor
        listarProdutos();      // Recarrega a tabela de produtos atualizada
    } else {
        alert("Erro ao excluir: " + dados.mensagem);
    }
}

async function editar(id) {
    const novoNome = prompt("Digite o novo nome do produto:");
    if (!novoNome) return;

    await fetch(`/produtos/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ nome_produto: novoNome })
    });

    listarProdutos();
}