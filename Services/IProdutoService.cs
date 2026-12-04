using LanchoneteApi.DTOs;

namespace LanchoneteApi.Services;

public interface IProdutoService
{
    Task<IEnumerable<ProdutoResponseDto>> ObterTodosAsync();
    Task<ProdutoResponseDto?> ObterPorIdAsync(int id);
    Task<ProdutoResponseDto> CriarAsync(ProdutoCreateDto dto);
    Task<bool> AtualizarAsync(int id, ProdutoUpdateDto dto);
    Task<bool> RemoverAsync(int id);
}