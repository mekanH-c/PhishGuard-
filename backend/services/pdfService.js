const puppeteer = require('puppeteer');

const generateScanPDF = async (scan) => {
  const getRiskColor = (score) => {
    if (score >= 60) return '#ef4444'; // Red/Crimson
    if (score >= 25) return '#f59e0b'; // Amber
    return '#10b981'; // Emerald
  };

  const riskColor = getRiskColor(scan.riskScore);
  const formattedDate = new Date(scan.createdAt).toUTCString();

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>PhishGuard Security Report - #${scan._id || scan.id}</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          background-color: #0b0f19;
          color: #f3f4f6;
          margin: 0;
          padding: 32px;
          line-height: 1.5;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 2px solid #1f293d;
          padding-bottom: 20px;
          margin-bottom: 24px;
        }
        .brand {
          font-size: 24px;
          font-weight: 800;
          color: #38bdf8;
          letter-spacing: -0.5px;
        }
        .brand span {
          color: #f59e0b;
        }
        .report-meta {
          font-size: 12px;
          color: #9ca3af;
          text-align: right;
        }
        .summary-card {
          background-color: #111827;
          border: 1px solid #1f2937;
          border-radius: 12px;
          padding: 24px;
          margin-bottom: 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .verdict-box {
          text-align: center;
        }
        .verdict-badge {
          display: inline-block;
          padding: 6px 16px;
          border-radius: 9999px;
          font-weight: 700;
          font-size: 14px;
          text-transform: uppercase;
          letter-spacing: 1px;
          background-color: ${riskColor}22;
          color: ${riskColor};
          border: 1px solid ${riskColor};
        }
        .score-display {
          font-size: 42px;
          font-weight: 900;
          color: ${riskColor};
          margin-top: 8px;
        }
        .input-box {
          background-color: #0d1117;
          border: 1px solid #21262d;
          border-radius: 8px;
          padding: 12px 16px;
          font-family: monospace;
          font-size: 13px;
          color: #e5e7eb;
          word-break: break-all;
          margin-bottom: 20px;
        }
        .section-title {
          font-size: 16px;
          font-weight: 700;
          color: #e5e7eb;
          margin-top: 24px;
          margin-bottom: 12px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .agent-card {
          background-color: #111827;
          border: 1px solid #1f2937;
          border-radius: 8px;
          padding: 16px;
          margin-bottom: 16px;
        }
        .agent-header {
          display: flex;
          justify-content: space-between;
          font-weight: 600;
          font-size: 14px;
          margin-bottom: 8px;
        }
        .indicator-list {
          margin: 8px 0 0 0;
          padding-left: 20px;
          font-size: 13px;
          color: #d1d5db;
        }
        .indicator-list li {
          margin-bottom: 4px;
        }
        .footer {
          margin-top: 40px;
          padding-top: 16px;
          border-top: 1px solid #1f293d;
          text-align: center;
          font-size: 11px;
          color: #6b7280;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="brand">PhishGuard <span>AI</span></div>
        <div class="report-meta">
          <div><strong>Report ID:</strong> ${scan._id || scan.id}</div>
          <div><strong>Timestamp:</strong> ${formattedDate}</div>
        </div>
      </div>

      <div class="summary-card">
        <div style="flex: 1; padding-right: 24px;">
          <div style="font-size: 12px; color: #9ca3af; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">Threat Assessment Verdict</div>
          <div style="font-size: 18px; font-weight: 700; color: #f9fafb; margin-top: 4px; margin-bottom: 12px;">
            Input Type: ${scan.inputType.toUpperCase()}
          </div>
          <div style="font-size: 14px; color: #d1d5db;">
            ${scan.explanation}
          </div>
        </div>
        <div class="verdict-box">
          <div class="verdict-badge">${scan.verdict}</div>
          <div class="score-display">${scan.riskScore}<span style="font-size: 18px; color: #9ca3af;">/100</span></div>
        </div>
      </div>

      <div class="section-title">Analyzed Target Payload</div>
      <div class="input-box">${scan.input}</div>

      <div class="section-title">Multi-Agent Telemetry Breakdown</div>

      <div class="agent-card">
        <div class="agent-header">
          <span style="color: #38bdf8;">1. Structure Agent Analysis</span>
          <span style="color: ${getRiskColor(scan.agentResults?.structure?.score || 0)};">Score: ${scan.agentResults?.structure?.score || 0}/100</span>
        </div>
        <ul class="indicator-list">
          ${(scan.agentResults?.structure?.riskIndicators || ['No structural anomalies detected']).map(i => `<li>${i}</li>`).join('')}
        </ul>
      </div>

      <div class="agent-card">
        <div class="agent-header">
          <span style="color: #a855f7;">2. Content & Social Engineering Agent Analysis</span>
          <span style="color: ${getRiskColor(scan.agentResults?.content?.score || 0)};">Score: ${scan.agentResults?.content?.score || 0}/100</span>
        </div>
        <ul class="indicator-list">
          ${(scan.agentResults?.content?.riskIndicators || ['No semantic threat markers detected']).map(i => `<li>${i}</li>`).join('')}
        </ul>
      </div>

      <div class="agent-card">
        <div class="agent-header">
          <span style="color: #f59e0b;">3. Reputation & Threat Intelligence Agent Analysis</span>
          <span style="color: ${getRiskColor(scan.agentResults?.reputation?.score || 0)};">Score: ${scan.agentResults?.reputation?.score || 0}/100</span>
        </div>
        <ul class="indicator-list">
          ${(scan.agentResults?.reputation?.riskIndicators || ['Clean threat intelligence record']).map(i => `<li>${i}</li>`).join('')}
        </ul>
      </div>

      <div class="footer">
        Generated by PhishGuard AI Autonomous Security Pipeline &bull; Confidential Cyber Intelligence &bull; https://phishguard.ai
      </div>
    </body>
    </html>
  `;

  try {
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '20px', right: '20px', bottom: '20px', left: '20px' },
    });
    await browser.close();
    return pdfBuffer;
  } catch (error) {
    console.error('[PDF Service] Puppeteer browser generation failed, using HTML document fallback:', error.message);
    return Buffer.from(htmlContent, 'utf-8');
  }
};

module.exports = { generateScanPDF };
