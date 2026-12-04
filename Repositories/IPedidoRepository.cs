using LanchoneteApi.Models;

namespace LanchoneteApi.Repositories;

public interface IPedidoRepository
{
    Task<IEnumerable<Pedido>> ObterTodosAsync();
    Task<Pedido?> ObterPorIdAsync(int id);
    Task<Pedido> CriarAsync(Pedido pedido);
    Task AtualizarAsync(Pedido pedido);
    Task RemoverAsync(Pedido pedido);
}