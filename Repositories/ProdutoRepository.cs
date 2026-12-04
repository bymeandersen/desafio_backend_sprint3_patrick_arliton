using LanchoneteApi.Data;
using LanchoneteApi.Models;
using Microsoft.EntityFrameworkCore;

namespace LanchoneteApi.Repositories;

public class ProdutoRepository : IProdutoRepository
{
    private readonly AppDbContext _context;

    public ProdutoRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<Produto>> ObterTodosAsync()
    {
        return await _context.Produtos
            .AsNoTracking()
            .OrderBy(p => p.Categoria)
            .ThenBy(p => p.Nome)
            .ToListAsync();
    }

    public async Task<Produto?> ObterPorIdAsync(int id)
    {
        return await _context.Produtos.FindAsync(id);
    }

    public async Task<IEnumerable<Produto>> ObterPorIdsAsync(IEnumerable<int> ids)
    {
        var listaIds = ids.Distinct().ToList();
        return await _context.Produtos
            .AsNoTracking()
            .Where(p => listaIds.Contains(p.Id))
            .ToListAsync();
    }

    public async Task<Produto> CriarAsync(Produto produto)
    {
        _context.Produtos.Add(produto);
        await _context.SaveChangesAsync();
        return produto;
    }

    public async Task AtualizarAsync(Produto produto)
    {
        _context.Produtos.Update(produto);
        await _context.SaveChangesAsync();
    }

    public async Task RemoverAsync(Produto produto)
    {
        _context.Produtos.Remove(produto);
        await _context.SaveChangesAsync();
    }
}