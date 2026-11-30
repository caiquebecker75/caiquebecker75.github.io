# NGV × 75 LAB · Display Savedent (NGV002)

Apresentação enxuta das duas opções do display de piso Savedent para a NGV: opção 1 (reprodução do display atual) e opção 2 (melhorias: cremalheira, travessas reguláveis, ganchos deslizantes com porta-etiqueta e comunicação cambiável no padrão Códice).

Link público (GitHub Pages): https://projetos.75lab.com.br/ngv-display-savedent-75lab/

- 10 telas no deck da agência (motor `deck.js`/`deck.css` da Bombril Carnaval, sem nenhuma tela de outro cliente).
- Renders do 3D aprovado (MODO 17, `~/modo_savedent`), 3D vivo da opção 2 em three.js (`assets/savedent3d.js`, mesmo GLB do AR), AR com QR (`projetos.75lab.com.br/ar/ngv-display-savedent/`) e prévia das folhas dos executivos com links do Drive.

## Montar

```bash
python3 fonte/montar.py
```

`fonte/links.json` guarda os links do Drive (pasta do projeto, PDFs e pastas de DXF) e o caminho local dos PDFs dos executivos.
