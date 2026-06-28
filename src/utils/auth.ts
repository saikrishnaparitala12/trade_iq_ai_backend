import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

export async function comparePassword(
    password: string,
    hash: string
): Promise<boolean> {

    return await bcrypt.compare(
        password,
        hash
    );
}

export function generateAccessToken(
    payload: any
): string {

    return jwt.sign(
        payload,
        process.env.JWT_SECRET!,
        {
            expiresIn: "1h",
        }
    );
}

export function generateRefreshToken(
    payload: any
): string {

    return jwt.sign(
        payload,
        process.env.JWT_REFRESH_SECRET!,
        {
            expiresIn: "30d",
        }
    );
}