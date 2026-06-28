const fs = require('fs');
let code = fs.readFileSync('js/finance.js', 'utf8');

code = code.replace(/<div class="association-card" onclick="selectAssociation\('\\$\{association\.id\}'\)"[\s\S]*?<\/div>\s*;/g, 
<div class="association-card" onclick="selectAssociation('\')" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border-radius: 12px; padding: 15px 20px; margin: 10px 0; box-shadow: 0 4px 15px rgba(0,0,0,0.1); cursor: pointer; transition: transform 0.2s ease; display: flex; justify-content: space-between; align-items: center;" onmouseover="this.style.transform='translateY(-3px)'" onmouseout="this.style.transform='translateY(0)'">
    <h4 style="margin: 0; font-size: 1.2rem; font-weight: bold;"><i class="fas fa-users" style="margin-left: 8px;"></i> \</h4>
    <div style="font-size: 1.1rem; background: rgba(255,255,255,0.2); width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
        <i class="fas fa-chevron-left" style="margin-right: -2px;"></i>
    </div>
</div>
\;);

code = code.replace(/<div class="cooperation-card" onclick="selectAssociation\('\\$\{cooperation\.id\}'\)"[\s\S]*?<\/div>\s*;/g, 
<div class="cooperation-card" onclick="selectAssociation('\')" style="background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); color: white; border-radius: 12px; padding: 15px 20px; margin: 10px 0; box-shadow: 0 4px 15px rgba(0,0,0,0.1); cursor: pointer; transition: transform 0.2s ease; display: flex; justify-content: space-between; align-items: center;" onmouseover="this.style.transform='translateY(-3px)'" onmouseout="this.style.transform='translateY(0)'">
    <h4 style="margin: 0; font-size: 1.2rem; font-weight: bold;"><i class="fas fa-handshake" style="margin-left: 8px;"></i> \</h4>
    <div style="font-size: 1.1rem; background: rgba(255,255,255,0.2); width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
        <i class="fas fa-chevron-left" style="margin-right: -2px;"></i>
    </div>
</div>
\;);

fs.writeFileSync('js/finance.js', code);
