const pool = require('../config/db');

function computeGrid(width_mm, height_mm) {
  const SHEET_W = 210, SHEET_H = 297, MARGIN = 5, GAP = 2;
  const usableW = SHEET_W - 2 * MARGIN; // 200
  const usableH = SHEET_H - 2 * MARGIN; // 287
  const cols = Math.floor((usableW + GAP) / (width_mm + GAP));
  const rows = Math.floor((usableH + GAP) / (height_mm + GAP));
  return { cols: Math.max(cols, 0), rows: Math.max(rows, 0), capacity: Math.max(cols, 0) * Math.max(rows, 0) };
}

exports.getConfig = async (req, res) => {
  try {
    const [users] = await pool.query(
      'SELECT establishment_name, charge_price, lost_token_price, theme_color, last_ticket_number FROM users WHERE id = ?',
      [req.user.id]
    );
    if (users.length === 0) return res.status(404).json({ message: 'Utilisateur non trouvé' });
    return res.json(users[0]);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.updateConfig = async (req, res) => {
  const { establishment_name, charge_price, lost_token_price, theme_color } = req.body;
  const fields = [];
  const values = [];
  if (establishment_name !== undefined) { fields.push('establishment_name = ?'); values.push(establishment_name); }
  if (charge_price !== undefined) { fields.push('charge_price = ?'); values.push(charge_price); }
  if (lost_token_price !== undefined) { fields.push('lost_token_price = ?'); values.push(lost_token_price); }
  if (theme_color !== undefined) { fields.push('theme_color = ?'); values.push(theme_color); }
  if (fields.length === 0) return res.status(400).json({ message: 'Aucun champ à mettre à jour' });
  values.push(req.user.id);

  try {
    await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
    const [users] = await pool.query(
      'SELECT establishment_name, charge_price, lost_token_price, theme_color, last_ticket_number FROM users WHERE id = ?',
      [req.user.id]
    );
    return res.json({ message: 'Configuration mise à jour avec succès', config: users[0] });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Erreur serveur' });
  }
};

exports.generateTickets = async (req, res) => {
  const { quantity, token_width_mm, token_height_mm } = req.body;
  if (!quantity || !token_width_mm || !token_height_mm) {
    return res.status(400).json({ message: 'quantity, token_width_mm et token_height_mm sont requis' });
  }
  const qty = parseInt(quantity, 10);
  const width = parseFloat(token_width_mm);
  const height = parseFloat(token_height_mm);
  if (!Number.isInteger(qty) || qty <= 0) {
    return res.status(400).json({ message: 'quantity doit être un entier supérieur à 0' });
  }
  if (!width || width <= 0 || !height || height <= 0) {
    return res.status(400).json({ message: 'token_width_mm et token_height_mm doivent être positifs' });
  }
  const { cols, rows, capacity } = computeGrid(width, height);
  if (qty > capacity) {
    return res.status(400).json({
      message: `Maximum ${capacity} jeton${capacity > 1 ? 's' : ''} possible${capacity > 1 ? 's' : ''} sur une feuille A4 avec cette taille (${width} × ${height} mm).`,
      capacity,
      grid: { cols, rows }
    });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [users] = await connection.query('SELECT last_ticket_number FROM users WHERE id = ? FOR UPDATE', [req.user.id]);
    if (users.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }

    const lastNumber = users[0].last_ticket_number ?? 0;
    const start_number = lastNumber + 1;
    const end_number = lastNumber + qty;

    await connection.query('UPDATE users SET last_ticket_number = ? WHERE id = ?', [end_number, req.user.id]);

    const [userInfo] = await connection.query('SELECT establishment_name, charge_price, lost_token_price, theme_color FROM users WHERE id = ?', [req.user.id]);
    const snapshotConfig = userInfo.length > 0 ? {
      establishment_name: userInfo[0].establishment_name,
      charge_price: userInfo[0].charge_price,
      lost_token_price: userInfo[0].lost_token_price,
      theme_color: userInfo[0].theme_color
    } : {};

    await connection.query(
      `INSERT INTO generation_batches (user_id, quantity, start_number, end_number, token_width_mm, token_height_mm, grid_cols, grid_rows, snapshot_config)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, qty, start_number, end_number, width, height, cols, rows, JSON.stringify(snapshotConfig)]
    );

    await connection.commit();

    return res.json({
      start_number,
      end_number,
      quantity: qty,
      grid: { cols, rows },
      config: snapshotConfig,
      dimensions: { width_mm: width, height_mm: height }
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Erreur lors de l’annulation de la transaction:', rollbackError.message);
      }
    }
    console.error(error);
    return res.status(500).json({ message: 'Erreur serveur' });
  } finally {
    if (connection) connection.release();
  }
};

exports.getHistory = async (req, res) => {
  try {
    const [batches] = await pool.query(
      'SELECT id, quantity, start_number, end_number, token_width_mm, token_height_mm, grid_cols, grid_rows, snapshot_config, created_at FROM generation_batches WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );
    return res.json({ batches });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Erreur serveur' });
  }
};
