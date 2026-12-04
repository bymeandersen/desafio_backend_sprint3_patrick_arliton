using LanchoneteApi.DTOs;
using LanchoneteApi.Models;
using LanchoneteApi.Repositories;

namespace LanchoneteApi.Services;

public class ProdutoService : IProdutoService
{
    private readonly IProdutoRepository _repository;

    public ProdutoService(IProdutoRepository repository)
    {
        _repository = repository;
    }

    public async Task<IEnumerable<ProdutoResponseDto>> ObterTodosAsync()
    {
        var produtos = await _repository.ObterTodosAsync();
        return produtos.Select(MapToResponse);
    }

    public async Task<ProdutoResponseDto?> ObterPorIdAsync(int id)
    {
        var produto = await _repository.ObterPorIdAsync(id);
        return produto is null ? null : MapToResponse(produto);
    }

    public async Task<ProdutoResponseDto> CriarAsync(ProdutoCreateDto dto)
    {
        var produto = new Produto
        {
            Nome = dto.Nome.Trim(),
            Descricao = dto.Descricao?.Trim(),
            Categoria = dto.Categoria.Trim(),
            Preco = dto.Preco,
            Disponivel = dto.Disponivel
        };

        var criado = await _repository.CriarAsync(produto);
        return MapToResponse(criado);
    }

    public async Task<bool> AtualizarAsync(int id, ProdutoUpdateDto dto)
    {
        var produto = await _repository.ObterPorIdAsync(id);
        if (produto is null) return false;

        produto.Nome = dto.Nome.Trim();
        produto.Descricao = dto.Descricao?.Trim();
        produto.Categoria = dto.Categoria.Trim();
        produto.Preco = dto.Preco;
        produto.Disponivel = dto.Disponivel;

        await _repository.AtualizarAsync(produto);
        return true;
    }

    public async Task<bool> RemoverAsync(int id)
    {
        var produto = await _repository.ObterPorIdAsync(id);
        if (produto is null) return false;

        await _repository.RemoverAsync(produto);
        return true;
    }

    private static ProdutoResponseDto MapToResponse(Produto produto) => new()
    {
        Id = produto.Id,
        Nome = produto.Nome,
        Descricao = produto.Descricao,
        Categoria = produto.Categoria,
        Preco = produto.Preco,
        Disponivel = produto.Disponivel
    };
}