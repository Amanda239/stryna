function auditIp(req) {
    const forwarded = String(req.headers?.['x-forwarded-for'] || '');
    const raw = forwarded.split(',')[0].trim() || req.socket?.remoteAddress || req.ip || '';
    return raw.replace(/^::ffff:/, '').slice(0, 45);
}

module.exports = { auditIp };
