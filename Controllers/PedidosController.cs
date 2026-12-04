using System.Security.Claims;
using LanchoneteApi.DTOs;
using LanchoneteApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LanchoneteApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PedidosController : ControllerBase
{
    private readonly IPedidoService _pedidoService;

    public PedidosController(IPedidoService pedidoService)
    {
        _pedidoService = pedidoService;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<PedidoResponseDto>>> GetAll()
    {
        var pedidos = await _pedidoService.ObterTodosAsync();
        return Ok(pedidos);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<PedidoResponseDto>> GetById(int id)
    {
        var pedido = await _pedidoService.ObterPorIdAsync(id);
        if (pedido is null) return NotFound(new { mensagem = "Pedido não encontrado." });
        return Ok(pedido);
    }

    [HttpPost]
    public async Task<ActionResult<PedidoResponseDto>> Create([FromBody] PedidoCreateDto dto)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(userIdClaim, out var usuarioId))
            return Unauthorized(new { mensagem = "Token inválido ou sem identificação de usuário." });

        var criado = await _pedidoService.CriarAsync(dto, usuarioId);
        return CreatedAtAction(nameof(GetById), new { id = criado.Id }, criado);
    }

    [HttpPut("{id:int}/status")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] PedidoStatusUpdateDto dto)
    {
        var atualizado = await _pedidoService.AtualizarStatusAsync(id, dto);
        if (!atualizado) return NotFound(new { mensagem = "Pedido não encontrado." });
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var removido = await _pedidoService.RemoverAsync(id);
        if (!removido) return NotFound(new { mensagem = "Pedido não encontrado." });
        return NoContent();
    }
}