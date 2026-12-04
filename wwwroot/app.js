const API_BASE = "https://localhost:7175";
const PRECO_MAXIMO = 9999.99;
const QUANTIDADE_MAXIMA_POR_ITEM = 100;
const STATUS_DISPONIVEIS = ["Recebido", "Em preparo", "Pronto", "Entregue"];
const CLIENTE_DEMO = {
    nome: "Cliente Teste",
    email: "cliente@lanchonete.com",
    senha: "Cliente123!",
    perfil: "Cliente"
};

let authToken = null;
let userPerfil = null;
let produtosCache = [];
let carrinho = [];

const alertBox = document.getElementById("alertBox");
const produtosGrid = document.getElementById("produtosGrid");
const carrinhoLista = document.getElementById("carrinhoLista");
const totalEstimadoEl = document.getElementById("totalEstimado");
const btnFinalizarPedido = document.getElementById("btnFinalizarPedido");
const dicaPedidoEl = document.getElementById("dicaPedido");
const pedidosTabela = document.getElementById("pedidosTabela");
const adminProdutoCard = document.getElementById("adminProdutoCard");
const userBadge = document.getElementById("userBadge");
const btnAbrirLogin = document.getElementById("btnAbrirLogin");
const btnAbrirCadastro = document.getElementById("btnAbrirCadastro");
const btnSair = document.getElementById("btnSair");

function escaparHtml(texto) {
    return String(texto ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
}

function mostrarAlerta(mensagem, tipo = "info") {
    alertBox.innerHTML = `
    <div class="alert alert-${tipo} alert-dismissible fade show" role="alert">
      ${escaparHtml(mensagem)}
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Fechar"></button>
    </div>
  `;
}

function formatarMoeda(valor) {
    const numero = Number(valor);
    if (!Number.isFinite(numero)) return "R$ 0,00";
    return numero.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

function validarPreco(preco) {
    return Number.isFinite(preco) && preco > 0 && preco <= PRECO_MAXIMO;
}

function authHeaders(incluirJson = true) {
    const headers = {};
    if (incluirJson) headers["Content-Type"] = "application/json";
    if (authToken) headers["Authorization"] = `Bearer ${authToken}`;
    return headers;
}

function sincronizarCarrinhoComProdutos() {
    carrinho = carrinho
        .map(item => {
            const atualizado = produtosCache.find(p => p.id === item.produtoId);
            if (!atualizado) return null;

            return {
                ...item,
                nome: atualizado.nome,
                preco: Number(atualizado.preco),
                quantidade: Math.min(Number(item.quantidade) || 1, QUANTIDADE_MAXIMA_POR_ITEM),
                disponivel: atualizado.disponivel !== false
            };
        })
        .filter(Boolean);
}

function atualizarEstadoAuth(dadosLogin = null) {
    if (dadosLogin?.token) {
        authToken = dadosLogin.token;
        userPerfil = dadosLogin.perfil || null;
        userBadge.className = "badge text-bg-success";
        userBadge.textContent = `${dadosLogin.name || dadosLogin.email} (${userPerfil || "Usuário"})`;
        adminProdutoCard.classList.toggle("d-none", userPerfil !== "Admin");
        btnAbrirLogin.classList.add("d-none");
        btnAbrirCadastro.classList.add("d-none");
        btnSair.classList.remove("d-none");
        dicaPedidoEl.textContent = `Máximo de ${QUANTIDADE_MAXIMA_POR_ITEM} unidades por item no pedido. Total oficial calculado no servidor.`;
    } else {
        authToken = null;
        userPerfil = null;
        userBadge.className = "badge text-bg-secondary";
        userBadge.textContent = "Não autenticado";
        adminProdutoCard.classList.add("d-none");
        btnAbrirLogin.classList.remove("d-none");
        btnAbrirCadastro.classList.remove("d-none");
        btnSair.classList.add("d-none");
        dicaPedidoEl.textContent = `Faça login para enviar o pedido. (Máx. ${QUANTIDADE_MAXIMA_POR_ITEM} por item)`;
    }
    renderizarProdutos();
    renderizarCarrinho();
}

async function lerRespostaJsonSegura(resp) {
    const texto = await resp.text();
    if (!texto) return null;
    try {
        return JSON.parse(texto);
    } catch {
        return { message: texto };
    }
}

async function autenticarComCredenciais(email, senha) {
    const resp = await fetch(`${API_BASE}/api/Auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, senha })
    });
    const dados = await lerRespostaJsonSegura(resp);
    if (!resp.ok) {
        throw new Error(dados?.message || dados?.title || "Falha no login.");
    }
    return dados;
}

async function carregarProdutos() {
    try {
        const resp = await fetch(`${API_BASE}/api/Produtos`);
        const dados = await lerRespostaJsonSegura(resp);
        if (!resp.ok) {
            throw new Error(dados?.message || dados?.title || `Falha ao carregar produtos (${resp.status})`);
        }
        produtosCache = Array.isArray(dados) ? dados : [];
        sincronizarCarrinhoComProdutos();
        renderizarProdutos();
        renderizarCarrinho();
    } catch (err) {
        mostrarAlerta(err.message, "danger");
    }
}

function renderizarProdutos() {
    if (!produtosCache.length) {
        produtosGrid.innerHTML = `<div class="col-12"><p class="text-muted">Nenhum produto cadastrado.</p></div>`;
        return;
    }

    produtosGrid.innerHTML = produtosCache.map(p => {
        const disponivel = p.disponivel !== false;
        const isAdmin = userPerfil === "Admin";
        return `
      <div class="col-md-6">
        <div class="card h-100 shadow-sm">
          <div class="card-body d-flex flex-column">
            <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
              <h5 class="card-title mb-0 text-break">${escaparHtml(p.nome)}</h5>
              <span class="badge text-bg-light border text-nowrap">${escaparHtml(p.categoria || "Item")}</span>
            </div>
            <p class="card-text text-muted small flex-grow-1 text-break">${escaparHtml(p.descricao || "")}</p>
            <div class="d-flex justify-content-between align-items-center gap-2 mt-3">
              <strong class="fs-6 text-nowrap">${formatarMoeda(p.preco)}</strong>
              <div class="d-flex flex-wrap gap-1">
                ${isAdmin ? `
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-primary"
                    onclick="abrirModalEditarProduto(${Number(p.id)})">
                    Editar
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-danger"
                    onclick="abrirModalExcluirProduto(${Number(p.id)})">
                    Excluir
                  </button>
                ` : ""}
                <button
                  type="button"
                  class="btn btn-sm ${disponivel ? "btn-dark" : "btn-secondary"}"
                  ${!disponivel ? "disabled" : ""}
                  onclick="adicionarAoCarrinho(${Number(p.id)})">
                  ${disponivel ? "Adicionar" : "Indisponível"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    }).join("");
}

window.abrirModalEditarProduto = function (produtoId) {
    const produto = produtosCache.find(p => p.id === produtoId);
    if (!produto) return;

    document.getElementById("editProdId").value = produto.id;
    document.getElementById("editProdNome").value = produto.nome || "";
    document.getElementById("editProdCategoria").value = produto.categoria || "Lanche";
    document.getElementById("editProdDescricao").value = produto.descricao || "";
    document.getElementById("editProdPreco").value = Number(produto.preco);
    document.getElementById("editProdDisponivel").checked = produto.disponivel !== false;

    const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById("editarProdutoModal"));
    modal.show();
};

document.getElementById("formEditarProduto").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!authToken || userPerfil !== "Admin") {
        mostrarAlerta("Apenas Admin pode editar produtos.", "warning");
        return;
    }

    const id = Number(document.getElementById("editProdId").value);
    const nome = document.getElementById("editProdNome").value.trim().slice(0, 80);
    const categoria = document.getElementById("editProdCategoria").value.trim().slice(0, 40);
    const descricao = document.getElementById("editProdDescricao").value.trim().slice(0, 200);
    const preco = parseFloat(document.getElementById("editProdPreco").value);
    const disponivel = document.getElementById("editProdDisponivel").checked;

    if (!validarPreco(preco)) {
        mostrarAlerta(`Informe um preço entre R$ 0,01 e R$ ${PRECO_MAXIMO.toFixed(2)}.`, "warning");
        return;
    }

    try {
        const resp = await fetch(`${API_BASE}/api/Produtos/${id}`, {
            method: "PUT",
            headers: authHeaders(true),
            body: JSON.stringify({ nome, categoria, descricao, preco, disponivel })
        });
        const dados = await lerRespostaJsonSegura(resp);
        if (!resp.ok) {
            throw new Error(dados?.message || dados?.title || `Erro ao atualizar produto (${resp.status})`);
        }

        bootstrap.Modal.getInstance(document.getElementById("editarProdutoModal"))?.hide();
        await carregarProdutos();
        mostrarAlerta(`Produto "${nome}" atualizado!`, "success");
    } catch (err) {
        mostrarAlerta(err.message, "danger");
    }
});

window.abrirModalExcluirProduto = function (produtoId) {
    const produto = produtosCache.find(p => p.id === produtoId);
    if (!produto) return;

    document.getElementById("excluirProdId").value = produto.id;
    document.getElementById("excluirProdNome").textContent = produto.nome || `Produto #${produto.id}`;

    const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById("excluirProdutoModal"));
    modal.show();
};

document.getElementById("btnConfirmarExclusao").addEventListener("click", async () => {
    if (!authToken || userPerfil !== "Admin") {
        mostrarAlerta("Apenas Admin pode excluir produtos.", "warning");
        return;
    }

    const id = Number(document.getElementById("excluirProdId").value);

    try {
        const resp = await fetch(`${API_BASE}/api/Produtos/${id}`, {
            method: "DELETE",
            headers: authHeaders(false)
        });
        const dados = await lerRespostaJsonSegura(resp);
        if (!resp.ok) {
            throw new Error(dados?.message || dados?.title || `Erro ao excluir produto (${resp.status})`);
        }

        bootstrap.Modal.getInstance(document.getElementById("excluirProdutoModal"))?.hide();
        await carregarProdutos();
        mostrarAlerta("Produto excluído com sucesso!", "success");
    } catch (err) {
        mostrarAlerta(err.message, "danger");
    }
});

window.adicionarAoCarrinho = function (produtoId) {
    const produto = produtosCache.find(p => p.id === produtoId);
    if (!produto || produto.disponivel === false) {
        mostrarAlerta("Este produto está indisponível no momento.", "warning");
        return;
    }

    const existente = carrinho.find(item => item.produtoId === produtoId);
    if (existente) {
        if (existente.quantidade >= QUANTIDADE_MAXIMA_POR_ITEM) {
            mostrarAlerta(
                `Limite atingido: você não pode pedir mais que ${QUANTIDADE_MAXIMA_POR_ITEM} unidades de "${produto.nome}" em um único pedido.`,
                "warning"
            );
            return;
        }
        existente.quantidade += 1;
        existente.preco = Number(produto.preco);
        existente.nome = produto.nome;
        existente.disponivel = true;
    } else {
        carrinho.push({
            produtoId: produto.id,
            nome: produto.nome,
            preco: Number(produto.preco),
            quantidade: 1,
            disponivel: true
        });
    }
    renderizarCarrinho();
};

window.alterarQuantidade = function (produtoId, delta) {
    const item = carrinho.find(i => i.produtoId === produtoId);
    const produtoAtual = produtosCache.find(p => p.id === produtoId);
    if (!item) return;

    if (delta > 0 && produtoAtual?.disponivel === false) {
        mostrarAlerta(`O item "${item.nome}" está indisponível e não pode ter a quantidade aumentada.`, "warning");
        renderizarCarrinho();
        return;
    }

    if (delta > 0 && item.quantidade >= QUANTIDADE_MAXIMA_POR_ITEM) {
        mostrarAlerta(
            `Limite atingido: você não pode pedir mais que ${QUANTIDADE_MAXIMA_POR_ITEM} unidades de "${item.nome}" em um único pedido.`,
            "warning"
        );
        return;
    }

    item.quantidade += delta;
    if (item.quantidade <= 0) {
        carrinho = carrinho.filter(i => i.produtoId !== produtoId);
    }
    renderizarCarrinho();
};

function renderizarCarrinho() {
    if (!carrinho.length) {
        carrinhoLista.innerHTML = `<li class="list-group-item text-muted">Nenhum item adicionado.</li>`;
        totalEstimadoEl.textContent = formatarMoeda(0);
        btnFinalizarPedido.disabled = true;
        return;
    }

    let total = 0;
    let temItemIndisponivel = false;

    carrinhoLista.innerHTML = carrinho.map(item => {
        const produtoAtual = produtosCache.find(p => p.id === item.produtoId);
        const disponivel = produtoAtual ? produtoAtual.disponivel !== false : false;
        if (!disponivel) temItemIndisponivel = true;

        const precoAtual = produtoAtual ? Number(produtoAtual.preco) : Number(item.preco);
        const nomeAtual = produtoAtual ? produtoAtual.nome : item.nome;
        const subtotal = precoAtual * item.quantidade;
        total += subtotal;

        return `
      <li class="list-group-item d-flex justify-content-between align-items-center gap-2 ${!disponivel ? "list-group-item-warning" : ""}">
        <div class="text-break">
          <div class="fw-semibold">
            ${escaparHtml(nomeAtual)}
            ${!disponivel ? `<span class="badge text-bg-danger ms-1">Indisponível</span>` : ""}
          </div>
          <small class="text-muted">${formatarMoeda(precoAtual)} cada · máx. ${QUANTIDADE_MAXIMA_POR_ITEM}</small>
        </div>
        <div class="d-flex align-items-center gap-1 text-nowrap">
          <button type="button" class="btn btn-outline-secondary btn-sm py-0 px-2" onclick="alterarQuantidade(${item.produtoId}, -1)">-</button>
          <span class="px-1">${item.quantidade}</span>
          <button
            type="button"
            class="btn btn-outline-secondary btn-sm py-0 px-2"
            ${!disponivel ? "disabled" : ""}
            onclick="alterarQuantidade(${item.produtoId}, 1)">+</button>
        </div>
      </li>
    `;
    }).join("");

    totalEstimadoEl.textContent = formatarMoeda(total);
    btnFinalizarPedido.disabled = !authToken || temItemIndisponivel;

    if (!authToken) {
        dicaPedidoEl.textContent = `Faça login para enviar o pedido. (Máx. ${QUANTIDADE_MAXIMA_POR_ITEM} por item)`;
    } else if (temItemIndisponivel) {
        dicaPedidoEl.textContent = "Remova ou reduza a zero o item indisponível para finalizar.";
    } else {
        dicaPedidoEl.textContent = `Máximo de ${QUANTIDADE_MAXIMA_POR_ITEM} unidades por item no pedido. Total oficial calculado no servidor.`;
    }
}

document.getElementById("formLogin").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("loginEmail").value.trim();
    const senha = document.getElementById("loginSenha").value;

    try {
        const dados = await autenticarComCredenciais(email, senha);
        atualizarEstadoAuth(dados);
        await carregarPedidos();

        bootstrap.Modal.getInstance(document.getElementById("loginModal"))?.hide();
        document.getElementById("loginSenha").value = "";
        mostrarAlerta("Autenticado com sucesso!", "success");
    } catch (err) {
        mostrarAlerta(err.message, "danger");
    }
});

document.getElementById("btnLoginClienteDemo").addEventListener("click", async () => {
    try {
        let dados;
        try {
            dados = await autenticarComCredenciais(CLIENTE_DEMO.email, CLIENTE_DEMO.senha);
        } catch {
            const regResp = await fetch(`${API_BASE}/api/Auth/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(CLIENTE_DEMO)
            });
            const regDados = await lerRespostaJsonSegura(regResp);
            if (!regResp.ok) {
                throw new Error(regDados?.message || regDados?.title || "Não foi possível criar/entrar com o cliente de teste.");
            }
            dados = regDados?.token
                ? regDados
                : await autenticarComCredenciais(CLIENTE_DEMO.email, CLIENTE_DEMO.senha);
        }

        atualizarEstadoAuth(dados);
        await carregarPedidos();
        bootstrap.Modal.getInstance(document.getElementById("loginModal"))?.hide();
        mostrarAlerta("Sessão iniciada como Cliente para teste!", "success");
    } catch (err) {
        mostrarAlerta(err.message, "danger");
    }
});

document.getElementById("formCadastro").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = document.getElementById("cadNome").value.trim().slice(0, 100);
    const email = document.getElementById("cadEmail").value.trim().slice(0, 150);
    const senha = document.getElementById("cadSenha").value;

    try {
        const resp = await fetch(`${API_BASE}/api/Auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nome, email, senha, perfil: "Cliente" })
        });
        const dados = await lerRespostaJsonSegura(resp);
        if (!resp.ok) {
            throw new Error(dados?.message || dados?.title || `Erro ao cadastrar (${resp.status})`);
        }

        bootstrap.Modal.getInstance(document.getElementById("cadastroModal"))?.hide();
        e.target.reset();

        if (dados?.token) {
            atualizarEstadoAuth(dados);
            await carregarPedidos();
            mostrarAlerta("Conta de cliente criada e sessão iniciada!", "success");
        } else {
            mostrarAlerta("Conta de cliente criada! Faça login para continuar.", "success");
        }
    } catch (err) {
        mostrarAlerta(err.message, "danger");
    }
});

btnSair.addEventListener("click", async () => {
    atualizarEstadoAuth(null);
    await carregarPedidos();
    mostrarAlerta("Sessão encerrada.", "info");
});

document.getElementById("btnAtualizarProdutos").addEventListener("click", carregarProdutos);

document.getElementById("formProduto").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!authToken) {
        mostrarAlerta("Faça login como Admin para cadastrar produtos.", "warning");
        return;
    }

    const nome = document.getElementById("prodNome").value.trim().slice(0, 80);
    const categoria = document.getElementById("prodCategoria").value.trim().slice(0, 40);
    const descricao = document.getElementById("prodDescricao").value.trim().slice(0, 200);
    const preco = parseFloat(document.getElementById("prodPreco").value);

    if (!validarPreco(preco)) {
        mostrarAlerta(`Informe um preço entre R$ 0,01 e R$ ${PRECO_MAXIMO.toFixed(2)}.`, "warning");
        return;
    }

    const payload = {
        nome,
        categoria,
        descricao,
        preco,
        disponivel: true
    };

    try {
        const resp = await fetch(`${API_BASE}/api/Produtos`, {
            method: "POST",
            headers: authHeaders(true),
            body: JSON.stringify(payload)
        });
        const dados = await lerRespostaJsonSegura(resp);
        if (!resp.ok) {
            throw new Error(dados?.message || dados?.title || `Erro ao cadastrar produto (${resp.status})`);
        }

        e.target.reset();
        document.getElementById("prodCategoria").value = "Lanche";
        await carregarProdutos();
        mostrarAlerta(`Produto "${dados.nome || nome}" cadastrado!`, "success");
    } catch (err) {
        mostrarAlerta(err.message, "danger");
    }
});

btnFinalizarPedido.addEventListener("click", async () => {
    if (!authToken || !carrinho.length) {
        mostrarAlerta("Faça login e adicione itens antes de finalizar o pedido.", "warning");
        return;
    }

    const haIndisponivel = carrinho.some(item => {
        const prod = produtosCache.find(p => p.id === item.produtoId);
        return !prod || prod.disponivel === false;
    });

    if (haIndisponivel) {
        mostrarAlerta("Há item indisponível no pedido atual. Remova-o antes de finalizar.", "warning");
        renderizarCarrinho();
        return;
    }

    const itemExcedente = carrinho.find(item => item.quantidade > QUANTIDADE_MAXIMA_POR_ITEM);
    if (itemExcedente) {
        mostrarAlerta(
            `Você não pode pedir mais que ${QUANTIDADE_MAXIMA_POR_ITEM} unidades de "${itemExcedente.nome}" em um único pedido.`,
            "warning"
        );
        return;
    }

    const payload = {
        itens: carrinho.map(i => ({
            produtoId: i.produtoId,
            quantidade: i.quantidade
        }))
    };

    try {
        const resp = await fetch(`${API_BASE}/api/Pedidos`, {
            method: "POST",
            headers: authHeaders(true),
            body: JSON.stringify(payload)
        });
        const dados = await lerRespostaJsonSegura(resp);
        if (!resp.ok) {
            throw new Error(dados?.message || dados?.title || `Erro ao criar pedido (${resp.status})`);
        }

        carrinho = [];
        renderizarCarrinho();
        await carregarPedidos();
        mostrarAlerta(`Pedido #${dados.id} criado! Total: ${formatarMoeda(dados.valorTotal)}`, "success");
    } catch (err) {
        mostrarAlerta(err.message, "danger");
    }
});

window.alterarStatusPedido = async function (pedidoId, novoStatus) {
    if (!authToken || userPerfil !== "Admin") return;

    try {
        let resp = await fetch(`${API_BASE}/api/Pedidos/${pedidoId}/status`, {
            method: "PUT",
            headers: authHeaders(true),
            body: JSON.stringify({ status: novoStatus })
        });

        if (resp.status === 405 || resp.status === 404) {
            resp = await fetch(`${API_BASE}/api/Pedidos/${pedidoId}/status`, {
                method: "PATCH",
                headers: authHeaders(true),
                body: JSON.stringify({ status: novoStatus })
            });
        }

        const dados = await lerRespostaJsonSegura(resp);
        if (!resp.ok) {
            throw new Error(dados?.message || dados?.title || `Erro ao atualizar status (${resp.status})`);
        }

        await carregarPedidos();
        mostrarAlerta(`Status do pedido #${pedidoId} atualizado para "${novoStatus}".`, "success");
    } catch (err) {
        mostrarAlerta(err.message, "danger");
    }
};

async function carregarPedidos() {
    if (!authToken) {
        pedidosTabela.innerHTML = `<tr><td colspan="4" class="text-muted">Faça login para visualizar os pedidos.</td></tr>`;
        return;
    }

    try {
        const resp = await fetch(`${API_BASE}/api/Pedidos`, {
            headers: authHeaders(false)
        });
        const dados = await lerRespostaJsonSegura(resp);
        if (!resp.ok) {
            throw new Error(dados?.message || dados?.title || `Falha ao carregar pedidos (${resp.status})`);
        }
        const pedidos = Array.isArray(dados) ? dados : [];

        if (!pedidos.length) {
            pedidosTabela.innerHTML = `<tr><td colspan="4" class="text-muted">Nenhum pedido encontrado.</td></tr>`;
            return;
        }

        const isAdmin = userPerfil === "Admin";

        pedidosTabela.innerHTML = pedidos.map(ped => {
            const resumoItens = (ped.itens || [])
                .map(i => `${Number(i.quantidade)}x ${escaparHtml(i.nomeProduto || `Produto #${i.produtoId}`)}`)
                .join(", ");

            const statusAtual = ped.status || "Recebido";
            const controleStatus = isAdmin
                ? `
          <select class="form-select form-select-sm" style="max-width: 170px;" onchange="alterarStatusPedido(${Number(ped.id)}, this.value)">
            ${STATUS_DISPONIVEIS.map(st => `
              <option value="${st}" ${st === statusAtual ? "selected" : ""}>${st}</option>
            `).join("")}
          </select>
        `
                : `<span class="badge text-bg-primary">${escaparHtml(statusAtual)}</span>`;

            return `
        <tr>
          <td>#${Number(ped.id)}</td>
          <td>${controleStatus}</td>
          <td class="text-break">${resumoItens}</td>
          <td class="text-nowrap"><strong>${formatarMoeda(ped.valorTotal)}</strong></td>
        </tr>
      `;
        }).join("");
    } catch (err) {
        mostrarAlerta(err.message, "danger");
    }
}

carregarProdutos();
renderizarCarrinho();