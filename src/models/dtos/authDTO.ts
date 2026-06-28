export interface SignupDTO {
    email: string;
    password: string;
    fullName: string;
    displayName?: string;
    timezone: string;
}

export interface LoginDTO {
    email: string;
    password: string;
}

export interface RefreshTokenDTO {
    refreshToken: string;
}

export interface LogoutDTO {
    refreshToken: string;
}