const API_BASE = 'https://api.github.com';

function getConfig(options = {}) {
    const token = String(options.token || process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '').trim();
    const fallbackRepo = String(process.env.GITHUB_AGENT_DEFAULT_REPO || process.env.GITHUB_REPO || 'johntezali56/UltraTech-MD').trim();
    const repo = String(options.repo || fallbackRepo).trim();
    const branch = String(options.branch || process.env.GITHUB_BRANCH || 'main').trim();
    const [defaultOwner, defaultName] = fallbackRepo.split('/');
    const [owner, name] = repo.includes('/') ? repo.split('/') : [defaultOwner, repo || defaultName];
    if (!owner || !name || owner.includes('/') || name.includes('/')) {
        throw new Error('Invalid GitHub repository. Use owner/repository.');
    }
    if (!token) throw new Error('GitHub token is not configured. Set GITHUB_TOKEN or GH_TOKEN.');
    return { token, owner, name, branch };
}

function validatePath(filePath) {
    const value = String(filePath || '').trim().replace(/^\/+/, '');
    if (!value || value.split('/').some(part => !part || part === '.' || part === '..')) {
        throw new Error('A valid repository-relative file path is required.');
    }
    return value;
}

function apiUrl(owner, repo, filePath) {
    const encodedPath = filePath.split('/').map(encodeURIComponent).join('/');
    return `${API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}`;
}

async function request(url, token, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            'Accept': 'application/vnd.github+json',
            'Authorization': `Bearer ${token}`,
            'X-GitHub-Api-Version': '2022-11-28',
            'User-Agent': 'UltraTech-MD-GitHub-Agent',
            ...(options.headers || {})
        },
        signal: AbortSignal.timeout(20000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        const error = new Error(data.message || `GitHub API returned HTTP ${response.status}`);
        error.status = response.status;
        throw error;
    }
    return data;
}

export async function getFileFromGit(filePath, options = {}) {
    const { token, owner, name, branch } = getConfig(options);
    const cleanPath = validatePath(filePath);
    const data = await request(`${apiUrl(owner, name, cleanPath)}?ref=${encodeURIComponent(branch)}`, token);
    if (Array.isArray(data)) {
        return {
            type: 'directory',
            repository: `${owner}/${name}`,
            path: cleanPath,
            entries: data.map(item => ({ name: item.name, type: item.type, path: item.path, url: item.html_url }))
        };
    }
    if (data.type !== 'file' || !data.content) {
        throw new Error('The requested path is not a readable text file.');
    }
    if (data.encoding !== 'base64') {
        throw new Error(`Unsupported GitHub content encoding: ${data.encoding || 'unknown'}`);
    }
    const content = Buffer.from(data.content.replace(/\s/g, ''), 'base64').toString('utf8');
    return {
        type: 'file',
        repository: `${owner}/${name}`,
        branch,
        path: cleanPath,
        sha: data.sha,
        content,
        url: data.html_url
    };
}

export async function updateFileInGit(filePath, newContent, commitMessage, options = {}) {
    const { token, owner, name, branch } = getConfig(options);
    const cleanPath = validatePath(filePath);
    if (typeof newContent !== 'string') throw new Error('File content must be a string.');
    if (newContent.length > 900000) throw new Error('File is too large for this GitHub Contents API operation.');

    const url = apiUrl(owner, name, cleanPath);
    let existingSha;
    try {
        const existing = await request(`${url}?ref=${encodeURIComponent(branch)}`, token);
        if (Array.isArray(existing) || !existing.sha) throw new Error('The target path is not a file.');
        existingSha = existing.sha;
    } catch (error) {
        if (error.status !== 404) throw error;
    }

    const payload = {
        message: String(commitMessage || `Update ${cleanPath} via UltraTechAI`).slice(0, 200),
        content: Buffer.from(newContent, 'utf8').toString('base64'),
        branch
    };
    if (existingSha) payload.sha = existingSha;

    const result = await request(url, token, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    return {
        action: existingSha ? 'updated' : 'created',
        repository: `${owner}/${name}`,
        branch,
        path: cleanPath,
        commit: result.commit?.sha || null,
        url: result.content?.html_url || null
    };
}
