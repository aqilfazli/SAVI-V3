import type {
  IStorage,
  User,
  InsertUser,
  Product,
  InsertProduct,
  Order,
  InsertOrder,
  OrderItem,
  InsertOrderItem,
  ForumThread,
  InsertForumThread,
  ForumComment,
  InsertForumComment,
  Robot,
  InsertRobot,
  SensorData,
  InsertSensorData,
  MaintenanceTask,
  InsertMaintenanceTask,
  ActivityLog,
  InsertActivityLog,
  CartItem,
  InsertCartItem,
  UserRole,
} from "@shared/schema";
import { query } from "./db";
import { randomUUID } from "crypto";

function toCamel(s: string) {
  return s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}

function toSnake(s: string) {
  return s.replace(/([A-Z])/g, (m) => `_${m.toLowerCase()}`);
}

function toRow(row: any) {
  if (!row || typeof row !== "object") return row;
  const out: any = {};
  for (const key of Object.keys(row)) {
    const camel = toCamel(key);
    out[camel] = row[key];
  }
  return out;
}

export class PostgresStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const res = await query(`SELECT * FROM users WHERE id = $1 LIMIT 1`, [id]);
    return toRow(res.rows[0]);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const res = await query(`SELECT * FROM users WHERE username = $1 LIMIT 1`, [username]);
    return toRow(res.rows[0]);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const res = await query(`SELECT * FROM users WHERE email = $1 LIMIT 1`, [email]);
    return toRow(res.rows[0]);
  }

  async createUser(data: InsertUser): Promise<User> {
    const id = randomUUID();
    const res = await query(
      `INSERT INTO users (id, uid, username, email, password, role, status, full_name, avatar, phone, address, is_active, refresh_token, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, now(), now()) RETURNING *`,
      [
        id,
        (data as any).uid || null,
        data.username,
        data.email,
        data.password,
        (data as any).role || "customer",
        (data as any).status || "active",
        data.fullName || null,
        null,
        null,
        null,
        true,
        null,
      ],
    );
    return toRow(res.rows[0]);
  }

  async updateUser(id: string, data: Partial<InsertUser>): Promise<User | undefined> {
    const sets: string[] = [];
    const values: any[] = [];
    let idx = 1;
    for (const [k, v] of Object.entries(data)) {
      const col = toSnake(k);
      sets.push(`"${col}" = $${idx}`);
      values.push(v);
      idx++;
    }
    if (sets.length === 0) return this.getUser(id);
    values.push(id);
    const sql = `UPDATE users SET ${sets.join(", ")}, updated_at = now() WHERE id = $${idx} RETURNING *`;
    const res = await query(sql, values);
    return toRow(res.rows[0]);
  }

  async updateUserRefreshToken(id: string, refreshToken: string | null): Promise<void> {
    await query(`UPDATE users SET refresh_token = $1, updated_at = now() WHERE id = $2`, [refreshToken, id]);
  }

  async getAllUsers(): Promise<User[]> {
    const res = await query(`SELECT * FROM users ORDER BY created_at DESC`);
    return res.rows.map(toRow);
  }

  async getUsersByRole(role: UserRole): Promise<User[]> {
    const res = await query(`SELECT * FROM users WHERE role = $1`, [role]);
    return res.rows.map(toRow);
  }

  async getUsersByStatus(status: string): Promise<User[]> {
    const res = await query(`SELECT * FROM users WHERE status = $1`, [status]);
    return res.rows.map(toRow);
  }

  async deleteUser(id: string): Promise<boolean> {
    const res = await query(`DELETE FROM users WHERE id = $1`, [id]);
    return res.rowCount > 0;
  }

  // Products
  async getProduct(id: string): Promise<Product | undefined> {
    const res = await query(`SELECT * FROM products WHERE id = $1 LIMIT 1`, [id]);
    return toRow(res.rows[0]);
  }

  async getAllProducts(): Promise<Product[]> {
    const res = await query(`SELECT * FROM products ORDER BY created_at DESC`);
    return res.rows.map(toRow);
  }

  async getActiveProducts(): Promise<Product[]> {
    const res = await query(`SELECT * FROM products WHERE is_active = true ORDER BY created_at DESC`);
    return res.rows.map(toRow);
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const id = randomUUID();
    const res = await query(
      `INSERT INTO products (id, name, description, price, stock, category, image, weight, unit, is_organic, harvest_date, is_active, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,now(),now()) RETURNING *`,
      [
        id,
        product.name,
        product.description || null,
        product.price,
        product.stock || 0,
        product.category || null,
        product.image || null,
        product.weight || null,
        product.unit || "kg",
        (product as any).isOrganic || false,
        (product as any).harvestDate || null,
        (product as any).isActive ?? true,
      ],
    );
    return toRow(res.rows[0]);
  }

  async updateProduct(id: string, data: Partial<InsertProduct>): Promise<Product | undefined> {
    const sets: string[] = [];
    const values: any[] = [];
    let idx = 1;
    for (const [k, v] of Object.entries(data)) {
      const col = toSnake(k);
      sets.push(`"${col}" = $${idx}`);
      values.push(v);
      idx++;
    }
    if (sets.length === 0) return this.getProduct(id);
    values.push(id);
    const sql = `UPDATE products SET ${sets.join(", ")}, updated_at = now() WHERE id = $${idx} RETURNING *`;
    const res = await query(sql, values);
    return toRow(res.rows[0]);
  }

  async deleteProduct(id: string): Promise<boolean> {
    const res = await query(`DELETE FROM products WHERE id = $1`, [id]);
    return res.rowCount > 0;
  }

  // Orders
  async getOrder(id: string): Promise<Order | undefined> {
    const res = await query(`SELECT * FROM orders WHERE id = $1 LIMIT 1`, [id]);
    return toRow(res.rows[0]);
  }

  async getOrdersByUser(userId: string): Promise<Order[]> {
    const res = await query(`SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC`, [userId]);
    return res.rows.map(toRow);
  }

  async getAllOrders(): Promise<Order[]> {
    const res = await query(`SELECT * FROM orders ORDER BY created_at DESC`);
    return res.rows.map(toRow);
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const id = randomUUID();
    const res = await query(
      `INSERT INTO orders (id, user_id, total_amount, status, shipping_address, notes, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,now(),now()) RETURNING *`,
      [id, order.userId, order.totalAmount, order.status || "pending", order.shippingAddress || null, order.notes || null],
    );
    return toRow(res.rows[0]);
  }

  async updateOrderStatus(id: string, status: string): Promise<Order | undefined> {
    // check current status to avoid double-decrementing stock when re-setting to delivered
    const before = await query(`SELECT status FROM orders WHERE id = $1 LIMIT 1`, [id]);
    const prev = before.rows[0] ? before.rows[0].status : null;

    const res = await query(`UPDATE orders SET status = $1, updated_at = now() WHERE id = $2 RETURNING *`, [status, id]);
    const updated = toRow(res.rows[0]);

    // if transitioned to delivered from a non-delivered state, decrement product stock
    try {
      if (status === "delivered" && prev !== "delivered") {
        const itemsRes = await query(`SELECT product_id, quantity FROM order_items WHERE order_id = $1`, [id]);
        for (const row of itemsRes.rows) {
          const productId = row.product_id;
          const qty = parseInt(row.quantity, 10);
          // decrement stock but not below zero
          await query(`UPDATE products SET stock = GREATEST(stock - $1, 0), updated_at = now() WHERE id = $2`, [qty, productId]);
        }
      }
    } catch (e) {
      console.log("[orders] failed to decrement stock:", e);
    }

    return updated;
  }

  async getOrderItems(orderId: string): Promise<OrderItem[]> {
    const res = await query(`SELECT * FROM order_items WHERE order_id = $1`, [orderId]);
    return res.rows.map(toRow);
  }

  async createOrderItem(data: InsertOrderItem): Promise<OrderItem> {
    const id = randomUUID();
    const res = await query(`INSERT INTO order_items (id, order_id, product_id, quantity, price) VALUES ($1,$2,$3,$4,$5) RETURNING *`, [id, data.orderId, data.productId, data.quantity, data.price]);
    return toRow(res.rows[0]);
  }

  // Forum
  async getForumThread(id: string): Promise<ForumThread | undefined> {
    const res = await query(`SELECT * FROM forum_threads WHERE id = $1 LIMIT 1`, [id]);
    return toRow(res.rows[0]);
  }

  async getAllForumThreads(): Promise<ForumThread[]> {
    const res = await query(`SELECT * FROM forum_threads ORDER BY created_at DESC`);
    return res.rows.map(toRow);
  }

  async createForumThread(data: InsertForumThread): Promise<ForumThread> {
    const id = randomUUID();
    const res = await query(`INSERT INTO forum_threads (id, user_id, title, content, category, is_pinned, is_locked, view_count, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,0,now(),now()) RETURNING *`, [id, data.userId, data.title, data.content, data.category || null, data.isPinned || false, data.isLocked || false]);
    return toRow(res.rows[0]);
  }

  async updateForumThread(id: string, data: Partial<InsertForumThread>): Promise<ForumThread | undefined> {
    const sets: string[] = [];
    const values: any[] = [];
    let idx = 1;
    for (const [k, v] of Object.entries(data)) {
      const col = toSnake(k);
      sets.push(`"${col}" = $${idx}`);
      values.push(v);
      idx++;
    }
    if (sets.length === 0) return this.getForumThread(id);
    values.push(id);
    const sql = `UPDATE forum_threads SET ${sets.join(", ")}, updated_at = now() WHERE id = $${idx} RETURNING *`;
    const res = await query(sql, values);
    return toRow(res.rows[0]);
  }

  async deleteForumThread(id: string): Promise<boolean> {
    const res = await query(`DELETE FROM forum_threads WHERE id = $1`, [id]);
    return res.rowCount > 0;
  }

  async incrementThreadViewCount(id: string): Promise<void> {
    await query(`UPDATE forum_threads SET view_count = view_count + 1 WHERE id = $1`, [id]);
  }

  async getForumComments(threadId: string): Promise<ForumComment[]> {
    const res = await query(`SELECT * FROM forum_comments WHERE thread_id = $1 ORDER BY created_at ASC`, [threadId]);
    return res.rows.map(toRow);
  }

  async createForumComment(data: InsertForumComment): Promise<ForumComment> {
    const id = randomUUID();
    const res = await query(`INSERT INTO forum_comments (id, thread_id, user_id, content, parent_id, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,now(),now()) RETURNING *`, [id, data.threadId, data.userId, data.content, data.parentId || null]);
    return toRow(res.rows[0]);
  }

  async deleteForumComment(id: string): Promise<boolean> {
    const res = await query(`DELETE FROM forum_comments WHERE id = $1`, [id]);
    return res.rowCount > 0;
  }

  // Robots
  async getRobot(id: string): Promise<Robot | undefined> {
    const res = await query(`SELECT * FROM robots WHERE id = $1 LIMIT 1`, [id]);
    return toRow(res.rows[0]);
  }

  async getRobotBySerialNumber(serialNumber: string): Promise<Robot | undefined> {
    const res = await query(`SELECT * FROM robots WHERE serial_number = $1 LIMIT 1`, [serialNumber]);
    return toRow(res.rows[0]);
  }

  async getAllRobots(): Promise<Robot[]> {
    const res = await query(`SELECT * FROM robots ORDER BY created_at ASC`);
    return res.rows.map(toRow);
  }

  async createRobot(data: InsertRobot): Promise<Robot> {
    const id = randomUUID();
    const res = await query(`INSERT INTO robots (id, name, serial_number, status, battery_level, current_task, location, last_maintenance, next_maintenance, plant_height, leaf_color, leaf_count, basket_fill, is_active, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,now(),now()) RETURNING *`, [id, data.name, data.serialNumber, data.status || 'idle', data.batteryLevel ?? 100, data.currentTask || null, data.location || null, data.lastMaintenance || null, data.nextMaintenance || null, (data as any).plantHeight ?? null, data.leafColor || null, data.leafCount ?? null, data.basketFill ?? 0, data.isActive ?? true]);
    return toRow(res.rows[0]);
  }

  async updateRobot(id: string, data: Partial<InsertRobot>): Promise<Robot | undefined> {
    const sets: string[] = [];
    const values: any[] = [];
    let idx = 1;
    for (const [k, v] of Object.entries(data)) {
      const col = toSnake(k);
      sets.push(`"${col}" = $${idx}`);
      values.push(v);
      idx++;
    }
    if (sets.length === 0) return this.getRobot(id);
    values.push(id);
    const sql = `UPDATE robots SET ${sets.join(", ")}, updated_at = now() WHERE id = $${idx} RETURNING *`;
    const res = await query(sql, values);
    return toRow(res.rows[0]);
  }

  async deleteRobot(id: string): Promise<boolean> {
    // remove ownership links first to avoid FK constraint errors
    await query(`DELETE FROM robot_owner WHERE robot_id = $1`, [id]);
    const res = await query(`DELETE FROM robots WHERE id = $1`, [id]);
    return res.rowCount > 0;
  }

  // Robot ownership
  async createRobotOwner(userId: string, robotId: string): Promise<{ id: string; userId: string; robotId: string; createdAt: Date }> {
    const id = randomUUID();
    const res = await query(`INSERT INTO robot_owner (id, user_id, robot_id, created_at) VALUES ($1,$2,$3,now()) RETURNING *`, [id, userId, robotId]);
    return toRow(res.rows[0]);
  }

  async getRobotsByUser(userId: string): Promise<Robot[]> {
    const res = await query(`SELECT r.* FROM robots r JOIN robot_owner ro ON ro.robot_id = r.id WHERE ro.user_id = $1 ORDER BY r.created_at ASC`, [userId]);
    return res.rows.map(toRow);
  }

  async getOwnersByRobot(robotId: string): Promise<Array<{ id: string; userId: string; robotId: string; createdAt: Date }>> {
    const res = await query(`SELECT * FROM robot_owner WHERE robot_id = $1`, [robotId]);
    return res.rows.map(toRow);
  }

  async deleteRobotOwner(userId: string, robotId: string): Promise<boolean> {
    const res = await query(`DELETE FROM robot_owner WHERE robot_id = $1 AND user_id = $2`, [robotId, userId]);
    return res.rowCount > 0;
  }

  // Sensor data
  async getSensorData(robotId: string, limit: number = 100): Promise<SensorData[]> {
    const res = await query(`SELECT * FROM sensor_data WHERE robot_id = $1 ORDER BY created_at DESC LIMIT $2`, [robotId, limit]);
    return res.rows.map(toRow);
  }

  async getLatestSensorData(): Promise<SensorData[]> {
    // Return latest row per robot (each row contains all sensor readings)
    const res = await query(`SELECT DISTINCT ON (robot_id) * FROM sensor_data ORDER BY robot_id, created_at DESC`);
    return res.rows.map(toRow);
  }

  async createSensorData(data: InsertSensorData): Promise<SensorData> {
    const id = randomUUID();
    try {
      const sql = `INSERT INTO sensor_data (id, robot_id, temperature, humidity, soil_moisture, light, location, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,now()) RETURNING *`;
      const params = [
        id,
        data.robotId,
        data.temperature ?? null,
        data.humidity ?? null,
        data.soilMoisture ?? null,
        data.light ?? null,
        data.location || null,
      ];
      console.log("[db] executing createSensorData", { sql, params });
      const res = await query(sql, params);
      console.log("[db] createSensorData result rows:", res.rows.length);
      return toRow(res.rows[0]);
    } catch (e) {
      console.error("[db] createSensorData failed", e);
      throw e;
    }
  }

  // Maintenance, activity logs, cart - simple implementations
  async getMaintenanceTask(id: string): Promise<MaintenanceTask | undefined> {
    const res = await query(`SELECT * FROM maintenance_tasks WHERE id = $1 LIMIT 1`, [id]);
    return toRow(res.rows[0]);
  }

  async getAllMaintenanceTasks(): Promise<MaintenanceTask[]> {
    const res = await query(`SELECT * FROM maintenance_tasks ORDER BY created_at DESC`);
    return res.rows.map(toRow);
  }

  async getMaintenanceTasksByTechnician(technicianId: string): Promise<MaintenanceTask[]> {
    const res = await query(`SELECT * FROM maintenance_tasks WHERE technician_id = $1`, [technicianId]);
    return res.rows.map(toRow);
  }

  async getMaintenanceTasksByRobot(robotId: string): Promise<MaintenanceTask[]> {
    const res = await query(`SELECT * FROM maintenance_tasks WHERE robot_id = $1`, [robotId]);
    return res.rows.map(toRow);
  }

  async createMaintenanceTask(data: InsertMaintenanceTask): Promise<MaintenanceTask> {
    const id = randomUUID();
    const res = await query(`INSERT INTO maintenance_tasks (id, robot_id, technician_id, title, description, status, priority, scheduled_date, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,now(),now()) RETURNING *`, [id, data.robotId, data.technicianId || null, data.title, data.description || null, data.status || 'scheduled', data.priority || 'medium', data.scheduledDate || null]);
    return toRow(res.rows[0]);
  }

  async updateMaintenanceTask(id: string, data: Partial<InsertMaintenanceTask>): Promise<MaintenanceTask | undefined> {
    const sets: string[] = [];
    const values: any[] = [];
    let idx = 1;
    for (const [k, v] of Object.entries(data)) {
      const col = toSnake(k);
      sets.push(`"${col}" = $${idx}`);
      values.push(v);
      idx++;
    }
    if (sets.length === 0) return this.getMaintenanceTask(id);
    values.push(id);
    const sql = `UPDATE maintenance_tasks SET ${sets.join(", ")}, updated_at = now() WHERE id = $${idx} RETURNING *`;
    const res = await query(sql, values);
    return toRow(res.rows[0]);
  }

  async createActivityLog(data: InsertActivityLog): Promise<ActivityLog> {
    const id = randomUUID();
    const res = await query(`INSERT INTO activity_logs (id, user_id, action, entity, entity_id, details, ip_address, user_agent, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,now()) RETURNING *`, [id, data.userId || null, data.action, data.entity || null, data.entityId || null, data.details ? JSON.stringify(data.details) : null, data.ipAddress || null, data.userAgent || null]);
    return toRow(res.rows[0]);
  }

  async getActivityLogs(limit: number = 100): Promise<ActivityLog[]> {
    const res = await query(`SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT $1`, [limit]);
    return res.rows.map(toRow);
  }

  async getActivityLogsByUser(userId: string): Promise<ActivityLog[]> {
    const res = await query(`SELECT * FROM activity_logs WHERE user_id = $1 ORDER BY created_at DESC`, [userId]);
    return res.rows.map(toRow);
  }

  async getCartItems(userId: string): Promise<CartItem[]> {
    const res = await query(`SELECT * FROM cart_items WHERE user_id = $1`, [userId]);
    return res.rows.map(toRow);
  }

  async addToCart(item: InsertCartItem): Promise<CartItem> {
    // If the same product already exists in the user's cart, increment the quantity
    const existing = await query(`SELECT * FROM cart_items WHERE user_id = $1 AND product_id = $2 LIMIT 1`, [item.userId, item.productId]);
    if (existing.rows && existing.rows.length > 0) {
      const existingRow = existing.rows[0];
      const newQuantity = (existingRow.quantity || 0) + (item.quantity || 0);
      const updated = await query(`UPDATE cart_items SET quantity = $1 WHERE id = $2 RETURNING *`, [newQuantity, existingRow.id]);
      return toRow(updated.rows[0]);
    }

    const id = randomUUID();
    const res = await query(`INSERT INTO cart_items (id, user_id, product_id, quantity, created_at) VALUES ($1,$2,$3,$4,now()) RETURNING *`, [id, item.userId, item.productId, item.quantity]);
    return toRow(res.rows[0]);
  }

  async updateCartItemQuantity(id: string, quantity: number): Promise<CartItem | undefined> {
    const res = await query(`UPDATE cart_items SET quantity = $1 WHERE id = $2 RETURNING *`, [quantity, id]);
    return toRow(res.rows[0]);
  }

  async removeFromCart(id: string): Promise<boolean> {
    const res = await query(`DELETE FROM cart_items WHERE id = $1`, [id]);
    return res.rowCount > 0;
  }

  async clearCart(userId: string): Promise<void> {
    await query(`DELETE FROM cart_items WHERE user_id = $1`, [userId]);
  }
}
