import swaggerJSDoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";
import { Express, Request, Response } from "express";

const options: swaggerJSDoc.Options = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "Trade IQ AI API Documentation",
            version: "1.0.0",
            description:
                "API documentation for Trade IQ AI Backend",
            contact: {
                name: "Trade IQ AI Support",
                email: "support@tradeiqai.com",
            },
        },

        servers: [
            {
                url:
                    process.env.API_URL ||
                    "http://localhost:3000/api/v1",
                description: "Local Development Server",
            },
            {
                url:
                    "https://api.tradeiqai.com/api/v1",
                description: "Production Server",
            },
        ],

        components: {
            securitySchemes: {
                bearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                },
            },
        },

        security: [
            {
                bearerAuth: [],
            },
        ],
    },

    apis: [
        "./src/routers/*.ts",
        "./src/models/*.ts",
    ],
};
const swaggerSpec = swaggerJSDoc(options);
const swaggerUiOptions = { explorer: true, swaggerOptions: { docExpansion: "none", persistAuthorization: true, }, };
export function setupSwagger(app: Express): void {
    app.use(
        "/api-docs",
        swaggerUi.serve,
        swaggerUi.setup(
            swaggerSpec,
            swaggerUiOptions
        )
    );

    app.get(
        "/swagger.json",
        (_req, res) => {

            res.setHeader(
                "Content-Type",
                "application/json"
            );

            res.send(
                swaggerSpec
            );
        }
    );

    console.log(
        "Swagger documentation available at /api-docs"
    );
}
