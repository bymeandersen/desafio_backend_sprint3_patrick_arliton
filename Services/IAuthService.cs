using LanchoneteApi.DTOs;

namespace LanchoneteApi.Services;

public interface IAuthService
{
    Task<AuthResponseDto> RegistrarAsync(RegisterDto dto);
    Task<AuthResponseDto> LoginAsync(LoginDto dto);
}