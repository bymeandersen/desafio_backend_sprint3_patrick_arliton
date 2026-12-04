using LanchoneteApi.DTOs;
using LanchoneteApi.Models;
using LanchoneteApi.Repositories;

namespace LanchoneteApi.Services;

public class PedidoService : IPedidoService
{
    private const int QuantidadeMaximaPorItem = 100;

    private readonly IPedidoRepository _pedidoRepository;
    private readonly IProdutoRepository _produtoRepository;

    public PedidoService(IPedidoRepository pedidoRepository, IProdutoRepository produtoRepository)
    {
        _pedidoRepository = pedidoRepository;
        _produtoRepository = produtoRepository;
    }

    public async Task<IEnumerable<PedidoResponseDto>> ObterTodosAsync()
    {
        var pedidos = await _pedidoRepository.ObterTodosAsync();
        return pedidos.Select(MapToResponse);
    }

    public async Task<PedidoResponseDto?> ObterPorIdAsync(int id)
    {
        var pedido = await _pedidoRepository.ObterPorIdAsync(id);
        return pedido is null ? null : MapToResponse(pedido);
    }

    public async Task<PedidoResponseDto> CriarAsync(PedidoCreateDto dto, int usuarioId)
    {
        if (dto.Itens is null || dto.Itens.Count == 0)
            throw new ArgumentException("O pedido deve conter pelo menos um item.");

        foreach (var itemDto in dto.Itens)
        {
            if (itemDto.Quantidade <= 0)
                throw new ArgumentException("A quantidade de cada item deve ser maior que zero.");

            if (itemDto.Quantidade > QuantidadeMaximaPorItem)
                throw new ArgumentException($"A quantidade máxima de cada item em um único pedido é {QuantidadeMaximaPorItem}.");
        }

        var idsSolicitados = dto.Itens.Select(i => i.ProdutoId).Distinct().ToList();
        var produtosEncontrados = (await _produtoRepository.ObterPorIdsAsync(idsSolicitados))
            .ToDictionary(p => p.Id);

        foreach (var itemDto in dto.Itens)
        {
            if (!produtosEncontrados.TryGetValue(itemDto.ProdutoId, out var produto))
                throw new KeyNotFoundException($"Produto com ID {itemDto.ProdutoId} não encontrado.");

            if (!produto.Disponivel)
                throw new InvalidOperationException($"O item '{produto.Nome}' está indisponível no momento.");
        }

        var pedido = new Pedido
        {
            DataPedido = DateTime.UtcNow,
            Status = "Recebido",
            UsuarioId = usuarioId,
            Itens = new List<ItemPedido>()
        };

        decimal valorTotal = 0m;

        foreach (var itemDto in dto.Itens)
        {
            var produto = produtosEncontrados[itemDto.ProdutoId];
            var precoUnitario = produto.Preco;
            var subtotal = precoUnitario * itemDto.Quantidade;

            valorTotal += subtotal;

            pedido.Itens.Add(new ItemPedido
            {
                ProdutoId = produto.Id,
                Quantidade = itemDto.Quantidade,
                PrecoUnitario = precoUnitario
            });
        }

        pedido.ValorTotal = valorTotal;

        var pedidoSalvo = await _pedidoRepository.CriarAsync(pedido);
        var pedidoCompleto = await _pedidoRepository.ObterPorIdAsync(pedidoSalvo.Id) ?? pedidoSalvo;
        return MapToResponse(pedidoCompleto);
    }

    public async Task<bool> AtualizarStatusAsync(int id, PedidoStatusUpdateDto dto)
    {
        var pedido = await _pedidoRepository.ObterPorIdAsync(id);
        if (pedido is null) return false;

        pedido.Status = dto.Status.Trim();
        await _pedidoRepository.AtualizarAsync(pedido);
        return true;
    }

    public async Task<bool> RemoverAsync(int id)
    {
        var pedido = await _pedidoRepository.ObterPorIdAsync(id);
        if (pedido is null) return false;

        await _pedidoRepository.RemoverAsync(pedido);
        return true;
    }

    private static PedidoResponseDto MapToResponse(Pedido pedido) => new()
    {
        Id = pedido.Id,
        DataPedido = pedido.DataPedido,
        Status = pedido.Status,
        ValorTotal = pedido.ValorTotal,
        Itens = pedido.Itens.Select(i => new ItemPedidoResponseDto
        {
            ProdutoId = i.ProdutoId,
            NomeProduto = i.Produto?.Nome ?? string.Empty,
            Quantidade = i.Quantidade,
            PrecoUnitario = i.PrecoUnitario
        }).ToList()
    };
}