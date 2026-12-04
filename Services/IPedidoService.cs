using LanchoneteApi.DTOs;

namespace LanchoneteApi.Services;

public interface IPedidoService
{
    Task<IEnumerable<PedidoResponseDto>> ObterTodosAsync();
    Task<PedidoResponseDto?> ObterPorIdAsync(int id);
    Task<PedidoResponseDto> CriarAsync(PedidoCreateDto dto, int usuarioId);
    Task<bool> AtualizarStatusAsync(int id, PedidoStatusUpdateDto dto);
    Task<bool> RemoverAsync(int id);
}