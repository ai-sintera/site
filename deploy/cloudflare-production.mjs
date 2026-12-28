import {
  assertProjectConfiguration,
  cloudflareRequest,
  requireEnvironment,
  requireProjectName,
} from './production-lib.mjs';

export function cloudflareConfiguration(environment) {
  const accountId = requireEnvironment(environment, 'CLOUDFLARE_ACCOUNT_ID');
  if (!/^[0-9a-f]{32}$/i.test(accountId)) {
    throw new Error('CLOUDFLARE_ACCOUNT_ID must be a 32-character account ID.');
  }
  return {
    token: requireEnvironment(environment, 'CLOUDFLARE_API_TOKEN'),
    accountId,
    projectName: requireProjectName(
      requireEnvironment(environment, 'CLOUDFLARE_PROJECT_NAME'),
    ),
  };
}

export function cloudflareProjectRoute(
  { accountId, projectName },
  suffix = '',
) {
  return `/accounts/${accountId}/pages/projects/${projectName}${suffix}`;
}

export async function getCloudflareProject(config) {
  const response = await cloudflareRequest(
    config.token,
    'GET',
    cloudflareProjectRoute(config),
  );
  return assertProjectConfiguration(response.result, config.projectName);
}

export async function getCloudflareDeployment(config, deploymentId) {
  const response = await cloudflareRequest(
    config.token,
    'GET',
    cloudflareProjectRoute(config, `/deployments/${deploymentId}`),
  );
  return response.result;
}

export async function listCloudflareProductionDeployments(config) {
  const deployments = [];
  let page = 1;
  let totalPages;
  do {
    const response = await cloudflareRequest(
      config.token,
      'GET',
      cloudflareProjectRoute(
        config,
        `/deployments?env=production&per_page=100&page=${page}`,
      ),
    );
    if (!Array.isArray(response.result)) {
      throw new Error('Cloudflare deployment list is missing.');
    }
    totalPages = response.result_info?.total_pages;
    if (!Number.isSafeInteger(totalPages) || totalPages < 0) {
      throw new Error('Cloudflare deployment pagination is invalid.');
    }
    if (totalPages === 0 && page === 1 && response.result.length === 0) {
      return [];
    }
    if (totalPages < 1) {
      throw new Error('Cloudflare deployment pagination has no valid pages.');
    }
    deployments.push(...response.result);
    page += 1;
  } while (page <= totalPages);
  if (
    deployments.some((deployment) => deployment.environment !== 'production')
  ) {
    throw new Error('Cloudflare returned a non-production rollback candidate.');
  }
  return deployments;
}

export async function rollbackCloudflareDeployment(config, deploymentId) {
  const response = await cloudflareRequest(
    config.token,
    'POST',
    cloudflareProjectRoute(config, `/deployments/${deploymentId}/rollback`),
  );
  return response.result;
}
