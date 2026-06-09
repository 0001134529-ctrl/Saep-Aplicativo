const express = require("express");
const mysql = require("mysql2");
const bodyParser = require("body-parser");
const path = require("path");

const app = express();

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

const conexao = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "User-12910",
    database: "saep_db"
});

conexao.connect(function (erro) {
    if (erro) {
        console.log("Erro ao conectar no MySQL");
        console.log(erro);
        return;
    }
    console.log("MySQL conectado com sucesso");
});

// ======================================
// LOGIN
// ======================================
app.post("/login", function (req, res) {
    const email = req.body.email;
    const senha = req.body.senha;

    if (!email || !senha) {
        return res.json({ sucesso: false, mensagem: "Preencha todos os campos" });
    }

    const sql = "SELECT * FROM usuarios WHERE email = ?";
    conexao.query(sql, [email], function (erro, resultado) {
        if (erro) {
            return res.json({ sucesso: false, mensagem: "Erro interno no servidor" });
        }
        if (resultado.length === 0) {
            return res.json({ sucesso: false, mensagem: "Usuário não encontrado" });
        }
        const usuario = resultado[0];
        if (usuario.senha !== senha) {
            return res.json({ sucesso: false, mensagem: "Senha incorreta" });
        }
        return res.json({ sucesso: true, nome: usuario.nome_usuario });
    });
});

// ======================================
// CADASTRO DE USUÁRIO
// ======================================
app.post("/cadastro", function (req, res) {
    const nome = req.body.nome;
    const email = req.body.email;
    const senha = req.body.senha;

    if (!nome || !email || !senha) {
        return res.json({ sucesso: false, mensagem: "Preencha todos os campos" });
    }

    const verifica = "SELECT * FROM usuarios WHERE email = ?";
    conexao.query(verifica, [email], function (erro, resultado) {
        if (erro) {
            return res.json({ sucesso: false, mensagem: "Erro interno no servidor" });
        }
        if (resultado.length > 0) {
            return res.json({ sucesso: false, mensagem: "Este email já está cadastrado" });
        }

        const sql = `INSERT INTO usuarios (nome_usuario, email, senha) VALUES (?, ?, ?)`;
        conexao.query(sql, [nome, email, senha], function (erro2) {
            if (erro2) {
                return res.json({ sucesso: false, mensagem: "Erro ao cadastrar usuário" });
            }
            return res.json({ sucesso: true, mensagem: "Usuário cadastrado com sucesso" });
        });
    });
});

// ======================================
// LISTAR PRODUTOS
// ======================================
app.get("/produtos", function (req, res) {
    const sql = `
    SELECT 
        produtos.id_produto,
        produtos.nome_produto,
        categorias.nome_categoria
    FROM produtos
    INNER JOIN categorias ON produtos.id_categoria = categorias.id_categoria
    ORDER BY produtos.nome_produto ASC
    `;
    conexao.query(sql, function (erro, resultado) {
        if (erro) {
            console.log(erro);
            return res.json([]);
        }
        return res.json(resultado);
    });
});

// ======================================
// CADASTRAR PRODUTO COM FIX DO BUG 'TAMANHO'
// ======================================
app.post("/produtos", function (req, res) {
    const nome_produto = req.body.nome_produto;
    const id_categoria = req.body.id_categoria;
    const quantidade = req.body.quantidade !== undefined ? parseInt(req.body.quantidade) : 0;

    if (!nome_produto || !id_categoria) {
        return res.json({ sucesso: false, mensagem: "Preencha todos os campos" });
    }

    const sqlProduto = `INSERT INTO produtos (nome_produto, id_categoria) VALUES (?, ?)`;
    conexao.query(sqlProduto, [nome_produto, id_categoria], function (erro, resultadoProd) {
        if (erro) {
            console.log(erro);
            return res.json({ sucesso: false, message: "Erro ao cadastrar produto" });
        }

        const novoIdProduto = resultadoProd.insertId;

        // CORREÇÃO AQUI: Adicionado a coluna 'tamanho' com valor padrão 'Único' para sanar o erro do seu printscreen
        const sqlVariacao = `INSERT INTO variacoes (id_produto, tamanho) VALUES (?, 'Único')`;

        conexao.query(sqlVariacao, [novoIdProduto], function (erro2, resultadoVar) {
            if (erro2) {
                console.log(erro2);
                return res.json({ sucesso: false, mensagem: "Produto criado, mas erro ao gerar variação." });
            }

            const novoIdVariacao = resultadoVar.insertId;
            const sqlEstoque = `INSERT INTO estoque (id_variacao, quantidade) VALUES (?, ?)`;

            conexao.query(sqlEstoque, [novoIdVariacao, quantidade], function (erro3) {
                if (erro3) {
                    console.log(erro3);
                    return res.json({ sucesso: false, mensagem: "Erro ao inicializar estoque do produto." });
                }

                return res.json({
                    sucesso: true,
                    mensagem: `Produto cadastrado com sucesso com estoque inicial de ${quantidade} unidade(s)!`
                });
            });
        });
    });
});

// ======================================
// EDITAR PRODUTO
// ======================================
app.put("/produtos/:id", function (req, res) {
    const id = req.params.id;
    const nome_produto = req.body.nome_produto;

    if (!nome_produto) {
        return res.json({ sucesso: false, mensagem: "Digite o nome do produto" });
    }

    const sql = `UPDATE produtos SET nome_produto = ? WHERE id_produto = ?`;
    conexao.query(sql, [nome_produto, id], function (erro) {
        if (erro) {
            console.log(erro);
            return res.json({ sucesso: false, mensagem: "Erro ao editar produto" });
        }
        return res.json({ sucesso: true, mensagem: "Produto updated" });
    });
});

// ======================================
// EXCLUIR PRODUTO (CORRIGIDO)
// ======================================
app.delete("/produtos/:id", function (req, res) {
    const id = req.params.id;

    // Para evitar erros de Chave Estrangeira (Foreign Key Constraint),
    // removemos os registros de trás para frente seguindo as dependências.
    
    // 1. Remove registros da tabela movimentacoes associados às variações do produto
    const sqlMovimentacoes = `
    DELETE FROM movimentacoes 
    WHERE id_variacao IN (SELECT id_variacao FROM variacoes WHERE id_produto = ?)
    `;

    // 2. Remove registros da tabela estoque associados às variações do produto
    const sqlEstoque = `
    DELETE FROM estoque 
    WHERE id_variacao IN (SELECT id_variacao FROM variacoes WHERE id_produto = ?)
    `;

    // 3. Remove as variações vinculadas ao produto
    const sqlVariacoes = `
    DELETE FROM variacoes 
    WHERE id_produto = ?
    `;

    // 4. Por fim, remove o produto da tabela principal
    const sqlProduto = `
    DELETE FROM produtos 
    WHERE id_produto = ?
    `;

    conexao.query(sqlMovimentacoes, [id], function (erroMov) {
        if (erroMov) {
            console.log(erroMov);
            return res.json({ sucesso: false, mensagem: "Erro ao limpar movimentações do produto." });
        }

        conexao.query(sqlEstoque, [id], function (erroEst) {
            if (erroEst) {
                console.log(erroEst);
                return res.json({ sucesso: false, mensagem: "Erro ao limpar estoque do produto." });
            }

            conexao.query(sqlVariacoes, [id], function (erroVar) {
                if (erroVar) {
                    console.log(erroVar);
                    return res.json({ sucesso: false, Extrato: "Erro ao limpar variações do produto." });
                }

                conexao.query(sqlProduto, [id], function (erroProd) {
                    if (erroProd) {
                        console.log(erroProd);
                        return res.json({ sucesso: false, mensagem: "Erro ao excluir o produto principal." });
                    }

                    return res.json({ sucesso: true, mensagem: "Produto e todas as suas dependências foram excluídos com sucesso!" });
                });
            });
        });
    });
});

// ======================================
// LISTAR ESTOQUE (ATUALIZADO COM DATA)
// ======================================
app.get("/estoque", function (req, res) {
    const sql = `
    SELECT
        variacoes.id_variacao,
        produtos.nome_produto,
        estoque.quantidade,
        estoque.data_estocagem
    FROM estoque
    INNER JOIN variacoes ON estoque.id_variacao = variacoes.id_variacao
    INNER JOIN produtos ON variacoes.id_produto = produtos.id_produto
    ORDER BY produtos.nome_produto ASC
    `;
    conexao.query(sql, function (erro, resultado) {
        if (erro) {
            console.log(erro);
            return res.json([]);
        }
        return res.json(resultado);
    });
});

// ======================================
// MOVIMENTAR ESTOQUE COM DATA CUSTOMIZADA
// ======================================
app.post("/movimentar-estoque", function (req, res) {
    const id_variacao = req.body.id_variacao;
    const tipo = req.body.tipo;
    const quantidade = parseInt(req.body.quantidade);
    const data_movimentacao = req.body.data_movimentacao; // Nova propriedade recebida

    if (!id_variacao || !tipo || !quantidade || !data_movimentacao) {
        return res.json({ sucesso: false, mensagem: "Preencha todos os campos" });
    }

    const busca = `SELECT quantidade FROM estoque WHERE id_variacao = ?`;
    conexao.query(busca, [id_variacao], function (erro, resultado) {
        if (erro) {
            console.log(erro);
            return res.json({ sucesso: false, mensagem: "Erro ao buscar estoque" });
        }
        if (resultado.length === 0) {
            return res.json({ sucesso: false, mensagem: "Produto não encontrado" });
        }

        let estoqueAtual = resultado[0].quantidade;

        if (tipo === "ENTRADA") {
            estoqueAtual += quantidade;
        } else if (tipo === "SAIDA") {
            if (quantidade > estoqueAtual) {
                return res.json({ sucesso: false, mensagem: "Estoque insuficiente" });
            }
            estoqueAtual -= quantidade;
        }

        // Atualiza a quantidade E a data informada pelo usuário no banco
        const atualiza = `
        UPDATE estoque
        SET quantidade = ?, data_estocagem = ?
        WHERE id_variacao = ?
        `;

        conexao.query(atualiza, [estoqueAtual, data_movimentacao, id_variacao], function (erro2) {
            if (erro2) {
                console.log(erro2);
                return res.json({ sucesso: false, mensagem: "Erro ao atualizar estoque" });
            }

            const movimentacao = `
            INSERT INTO movimentacoes (id_variacao, tipo_movimentacao, quantidade)
            VALUES (?, ?, ?)
            `;
            conexao.query(movimentacao, [id_variacao, tipo, quantidade]);

            let alerta = "";
            if (estoqueAtual < 10) {
                alerta = "⚠ Estoque abaixo do mínimo";
            }

            return res.json({
                sucesso: true,
                mensagem: "Estoque atualizado com sucesso",
                estoque: estoqueAtual,
                alerta: alerta
            });
        });
    });
});

const PORTA = 3000;
app.listen(PORTA, function () {
    console.log("=================================");
    console.log("Servidor rodando com sucesso");
    console.log(`http://localhost:${PORTA}/login.html`);
    console.log("=================================");
});