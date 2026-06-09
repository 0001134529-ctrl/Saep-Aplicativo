async function listarEstoque() {
    const resposta = await fetch("/estoque");
    const estoque = await resposta.json();

    let html = "";
    estoque.forEach(function (item) {
        let alerta = "";

        if (item.quantidade < 10) {
            alerta = `
            <span class="alerta">
                ⚠ Estoque Baixo
            </span>
            `;
        }

        let dataFormatada = "Não informada";
        if (item.data_estocagem) {
            const data = new Date(item.data_estocagem);
            dataFormatada = data.toLocaleDateString("pt-BR") + " às " + 
                            data.toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' });
        }

        html += `
        <tr>
            <td>${item.id_variacao}</td>
            <td>${item.nome_produto}</td>
            <td>${item.quantidade}</td>
            <td>${dataFormatada}</td>
            <td>${alerta}</td>
        </tr>
        `;
    });

    document.getElementById("tabelaEstoque").innerHTML = html;
}

listarEstoque();

async function movimentarEstoque() {
    const id_variacao = document.getElementById("idVariacao").value;
    const tipo = document.getElementById("tipo").value;
    const quantidade = document.getElementById("quantidade").value;
    
    // Captura o valor da nova data customizada
    const data_movimentacao = document.getElementById("dataMovimentacao").value;

    if (id_variacao === "" || quantidade === "" || data_movimentacao === "") {
        alert("Preencha todos os campos, incluindo a data e hora!");
        return;
    }

    const resposta = await fetch("/movimentar-estoque", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            id_variacao,
            tipo,
            quantidade,
            data_movimentacao // Enviando a data para o backend
        })
    });

    const dados = await resposta.json();

    alert(
        dados.mensagem +
        "\nEstoque Atual: " +
        dados.estoque +
        "\n" +
        dados.alerta
    );

    // Limpa o campo de data após o sucesso
    document.getElementById("dataMovimentacao").value = "";
    listarEstoque();
}