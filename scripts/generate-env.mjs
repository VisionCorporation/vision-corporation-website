
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';

if (existsSync('.env')) {
    process.loadEnvFile('.env');
}

dotenv.config();

const {
    CONTENTFUL_SPACE_ID,
    CONTENTFUL_ACCESS_TOKEN,
    NEWSLETTER_BACKEND_BASE_URL,
    NEWSLETTER_PASSWORD
} = process.env;

const requiredVariables = {
    CONTENTFUL_SPACE_ID,
    CONTENTFUL_ACCESS_TOKEN,
    NEWSLETTER_BACKEND_BASE_URL,
    NEWSLETTER_PASSWORD
};

const missingVariables = Object.entries(requiredVariables)
    .filter(([, value]) => !value)
    .map(([key]) => key);

if (missingVariables.length > 0) {
    throw new Error(
        `Missing environment variables: ${missingVariables.join(', ')}. Check your .env file.`
    );
}

const environmentDirectory = 'src/environments';

await mkdir(environmentDirectory, { recursive: true });

const createEnvironment = (production) => `
export const environment = {
  production: ${production},
  baseUrl: '${NEWSLETTER_BACKEND_BASE_URL}',
  newsletterPassword: '${NEWSLETTER_PASSWORD}',
  contentful: {
    spaceId: '${CONTENTFUL_SPACE_ID}',
    accessToken: '${CONTENTFUL_ACCESS_TOKEN}',
  },
};
`;

await Promise.all([
    writeFile(
        `${environmentDirectory}/environment.ts`,
        createEnvironment(false)
    ),
    writeFile(
        `${environmentDirectory}/environment.prod.ts`,
        createEnvironment(true)
    ),
]);

console.log('Angular environment files generated successfully.');
