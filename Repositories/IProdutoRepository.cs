using LanchoneteApi.Models;

namespace LanchoneteApi.Repositories;

public interface IProdutoRepository
{
    Task<IEnumerable<Produto>> ObterTodosAsync();
    Task<Produto?> ObterPorIdAsync(int id);
    Task<IEnumerable<Produto>> ObterPorIdsAsync(IEnumerable<int> ids);
    Task<Produto> CriarAsync(Produto produto);
    Task AtualizarAsync(Produto produto);
    Task RemoverAsync(Produto produto);
}