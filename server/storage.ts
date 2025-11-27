import { 
  type User, type InsertUser, 
  type Product, type InsertProduct,
  type Order, type InsertOrder,
  type OrderItem, type InsertOrderItem,
  type ForumThread, type InsertForumThread,
  type ForumComment, type InsertForumComment,
  type Robot, type InsertRobot,
  type SensorData, type InsertSensorData,
  type MaintenanceTask, type InsertMaintenanceTask,
  type ActivityLog, type InsertActivityLog,
  type CartItem, type InsertCartItem,
  type UserRole
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<InsertUser>): Promise<User | undefined>;
  updateUserRefreshToken(id: string, refreshToken: string | null): Promise<void>;
  getAllUsers(): Promise<User[]>;
  getUsersByRole(role: UserRole): Promise<User[]>;
  deleteUser(id: string): Promise<boolean>;

  getProduct(id: string): Promise<Product | undefined>;
  getAllProducts(): Promise<Product[]>;
  getActiveProducts(): Promise<Product[]>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, data: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: string): Promise<boolean>;

  getOrder(id: string): Promise<Order | undefined>;
  getOrdersByUser(userId: string): Promise<Order[]>;
  getAllOrders(): Promise<Order[]>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrderStatus(id: string, status: string): Promise<Order | undefined>;
  
  getOrderItems(orderId: string): Promise<OrderItem[]>;
  createOrderItem(item: InsertOrderItem): Promise<OrderItem>;

  getForumThread(id: string): Promise<ForumThread | undefined>;
  getAllForumThreads(): Promise<ForumThread[]>;
  createForumThread(thread: InsertForumThread): Promise<ForumThread>;
  updateForumThread(id: string, data: Partial<InsertForumThread>): Promise<ForumThread | undefined>;
  deleteForumThread(id: string): Promise<boolean>;
  incrementThreadViewCount(id: string): Promise<void>;

  getForumComments(threadId: string): Promise<ForumComment[]>;
  createForumComment(comment: InsertForumComment): Promise<ForumComment>;
  deleteForumComment(id: string): Promise<boolean>;

  getRobot(id: string): Promise<Robot | undefined>;
  getAllRobots(): Promise<Robot[]>;
  createRobot(robot: InsertRobot): Promise<Robot>;
  updateRobot(id: string, data: Partial<InsertRobot>): Promise<Robot | undefined>;
  deleteRobot(id: string): Promise<boolean>;

  getSensorData(robotId: string, limit?: number): Promise<SensorData[]>;
  getLatestSensorData(): Promise<SensorData[]>;
  createSensorData(data: InsertSensorData): Promise<SensorData>;

  getMaintenanceTask(id: string): Promise<MaintenanceTask | undefined>;
  getAllMaintenanceTasks(): Promise<MaintenanceTask[]>;
  getMaintenanceTasksByTechnician(technicianId: string): Promise<MaintenanceTask[]>;
  getMaintenanceTasksByRobot(robotId: string): Promise<MaintenanceTask[]>;
  createMaintenanceTask(task: InsertMaintenanceTask): Promise<MaintenanceTask>;
  updateMaintenanceTask(id: string, data: Partial<InsertMaintenanceTask>): Promise<MaintenanceTask | undefined>;

  createActivityLog(log: InsertActivityLog): Promise<ActivityLog>;
  getActivityLogs(limit?: number): Promise<ActivityLog[]>;
  getActivityLogsByUser(userId: string): Promise<ActivityLog[]>;

  getCartItems(userId: string): Promise<CartItem[]>;
  addToCart(item: InsertCartItem): Promise<CartItem>;
  updateCartItemQuantity(id: string, quantity: number): Promise<CartItem | undefined>;
  removeFromCart(id: string): Promise<boolean>;
  clearCart(userId: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private products: Map<string, Product>;
  private orders: Map<string, Order>;
  private orderItems: Map<string, OrderItem>;
  private forumThreads: Map<string, ForumThread>;
  private forumComments: Map<string, ForumComment>;
  private robots: Map<string, Robot>;
  private sensorData: Map<string, SensorData>;
  private maintenanceTasks: Map<string, MaintenanceTask>;
  private activityLogs: Map<string, ActivityLog>;
  private cartItems: Map<string, CartItem>;

  constructor() {
    this.users = new Map();
    this.products = new Map();
    this.orders = new Map();
    this.orderItems = new Map();
    this.forumThreads = new Map();
    this.forumComments = new Map();
    this.robots = new Map();
    this.sensorData = new Map();
    this.maintenanceTasks = new Map();
    this.activityLogs = new Map();
    this.cartItems = new Map();

    this.seedData();
  }

  private seedData() {
    const robot1: Robot = {
      id: randomUUID(),
      name: "SAVI-01",
      serialNumber: "SV-2024-001",
      status: "active",
      batteryLevel: 85,
      currentTask: "Harvesting Zone A",
      location: "Greenhouse Zone A",
      lastMaintenance: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      nextMaintenance: new Date(Date.now() + 23 * 24 * 60 * 60 * 1000),
      plantHeight: "25.5",
      leafColor: "green",
      leafCount: 12,
      basketFill: 45,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.robots.set(robot1.id, robot1);

    const robot2: Robot = {
      id: randomUUID(),
      name: "SAVI-02",
      serialNumber: "SV-2024-002",
      status: "charging",
      batteryLevel: 35,
      currentTask: null,
      location: "Charging Station",
      lastMaintenance: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      nextMaintenance: new Date(Date.now() + 27 * 24 * 60 * 60 * 1000),
      plantHeight: null,
      leafColor: null,
      leafCount: null,
      basketFill: 0,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.robots.set(robot2.id, robot2);

    const sensorTypes = [
      { type: "temperature", unit: "°C", min: 20, max: 35 },
      { type: "humidity", unit: "%", min: 40, max: 80 },
      { type: "soil_moisture", unit: "%", min: 30, max: 70 },
      { type: "light", unit: "lux", min: 5000, max: 15000 },
    ];

    for (let i = 0; i < 24; i++) {
      sensorTypes.forEach(sensor => {
        const value = (sensor.min + Math.random() * (sensor.max - sensor.min)).toFixed(2);
        const sensorEntry: SensorData = {
          id: randomUUID(),
          robotId: robot1.id,
          sensorType: sensor.type,
          value: value,
          unit: sensor.unit,
          location: "Greenhouse Zone A",
          isNormal: true,
          createdAt: new Date(Date.now() - i * 60 * 60 * 1000),
        };
        this.sensorData.set(sensorEntry.id, sensorEntry);
      });
    }

    const products = [
      { name: "Sawi Hijau Organik", price: "15000", category: "vegetables", isOrganic: true },
      { name: "Kangkung Segar", price: "12000", category: "vegetables", isOrganic: false },
      { name: "Bayam Merah", price: "18000", category: "vegetables", isOrganic: true },
      { name: "Selada Keriting", price: "20000", category: "vegetables", isOrganic: true },
      { name: "Pakcoy Baby", price: "16000", category: "vegetables", isOrganic: false },
    ];

    products.forEach((p, index) => {
      const product: Product = {
        id: randomUUID(),
        name: p.name,
        description: `Fresh ${p.name} from SAVI greenhouse`,
        price: p.price,
        stock: 50 + index * 10,
        category: p.category,
        image: null,
        weight: "0.5",
        unit: "kg",
        isOrganic: p.isOrganic,
        harvestDate: new Date(),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.products.set(product.id, product);
    });
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      role: insertUser.role || "customer",
      fullName: insertUser.fullName || null,
      avatar: insertUser.avatar || null,
      phone: insertUser.phone || null,
      address: insertUser.address || null,
      isActive: insertUser.isActive ?? true,
      refreshToken: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: string, data: Partial<InsertUser>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    const updatedUser = { ...user, ...data, updatedAt: new Date() };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async updateUserRefreshToken(id: string, refreshToken: string | null): Promise<void> {
    const user = this.users.get(id);
    if (user) {
      user.refreshToken = refreshToken;
      this.users.set(id, user);
    }
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async getUsersByRole(role: UserRole): Promise<User[]> {
    return Array.from(this.users.values()).filter(user => user.role === role);
  }

  async deleteUser(id: string): Promise<boolean> {
    return this.users.delete(id);
  }

  async getProduct(id: string): Promise<Product | undefined> {
    return this.products.get(id);
  }

  async getAllProducts(): Promise<Product[]> {
    return Array.from(this.products.values());
  }

  async getActiveProducts(): Promise<Product[]> {
    return Array.from(this.products.values()).filter(p => p.isActive);
  }

  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    const id = randomUUID();
    const product: Product = { 
      ...insertProduct, 
      id,
      description: insertProduct.description || null,
      stock: insertProduct.stock ?? 0,
      category: insertProduct.category || null,
      image: insertProduct.image || null,
      weight: insertProduct.weight || null,
      unit: insertProduct.unit || "kg",
      isOrganic: insertProduct.isOrganic ?? false,
      harvestDate: insertProduct.harvestDate || null,
      isActive: insertProduct.isActive ?? true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.products.set(id, product);
    return product;
  }

  async updateProduct(id: string, data: Partial<InsertProduct>): Promise<Product | undefined> {
    const product = this.products.get(id);
    if (!product) return undefined;
    const updatedProduct = { ...product, ...data, updatedAt: new Date() };
    this.products.set(id, updatedProduct);
    return updatedProduct;
  }

  async deleteProduct(id: string): Promise<boolean> {
    return this.products.delete(id);
  }

  async getOrder(id: string): Promise<Order | undefined> {
    return this.orders.get(id);
  }

  async getOrdersByUser(userId: string): Promise<Order[]> {
    return Array.from(this.orders.values()).filter(order => order.userId === userId);
  }

  async getAllOrders(): Promise<Order[]> {
    return Array.from(this.orders.values());
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const id = randomUUID();
    const order: Order = { 
      ...insertOrder, 
      id,
      status: insertOrder.status || "pending",
      shippingAddress: insertOrder.shippingAddress || null,
      notes: insertOrder.notes || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.orders.set(id, order);
    return order;
  }

  async updateOrderStatus(id: string, status: string): Promise<Order | undefined> {
    const order = this.orders.get(id);
    if (!order) return undefined;
    const updatedOrder = { ...order, status: status as any, updatedAt: new Date() };
    this.orders.set(id, updatedOrder);
    return updatedOrder;
  }

  async getOrderItems(orderId: string): Promise<OrderItem[]> {
    return Array.from(this.orderItems.values()).filter(item => item.orderId === orderId);
  }

  async createOrderItem(insertItem: InsertOrderItem): Promise<OrderItem> {
    const id = randomUUID();
    const item: OrderItem = { ...insertItem, id };
    this.orderItems.set(id, item);
    return item;
  }

  async getForumThread(id: string): Promise<ForumThread | undefined> {
    return this.forumThreads.get(id);
  }

  async getAllForumThreads(): Promise<ForumThread[]> {
    return Array.from(this.forumThreads.values()).sort((a, b) => 
      (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0)
    );
  }

  async createForumThread(insertThread: InsertForumThread): Promise<ForumThread> {
    const id = randomUUID();
    const thread: ForumThread = { 
      ...insertThread, 
      id,
      category: insertThread.category || null,
      isPinned: insertThread.isPinned ?? false,
      isLocked: insertThread.isLocked ?? false,
      viewCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.forumThreads.set(id, thread);
    return thread;
  }

  async updateForumThread(id: string, data: Partial<InsertForumThread>): Promise<ForumThread | undefined> {
    const thread = this.forumThreads.get(id);
    if (!thread) return undefined;
    const updatedThread = { ...thread, ...data, updatedAt: new Date() };
    this.forumThreads.set(id, updatedThread);
    return updatedThread;
  }

  async deleteForumThread(id: string): Promise<boolean> {
    return this.forumThreads.delete(id);
  }

  async incrementThreadViewCount(id: string): Promise<void> {
    const thread = this.forumThreads.get(id);
    if (thread) {
      thread.viewCount = (thread.viewCount || 0) + 1;
      this.forumThreads.set(id, thread);
    }
  }

  async getForumComments(threadId: string): Promise<ForumComment[]> {
    return Array.from(this.forumComments.values())
      .filter(comment => comment.threadId === threadId)
      .sort((a, b) => (a.createdAt?.getTime() || 0) - (b.createdAt?.getTime() || 0));
  }

  async createForumComment(insertComment: InsertForumComment): Promise<ForumComment> {
    const id = randomUUID();
    const comment: ForumComment = { 
      ...insertComment, 
      id,
      parentId: insertComment.parentId || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.forumComments.set(id, comment);
    return comment;
  }

  async deleteForumComment(id: string): Promise<boolean> {
    return this.forumComments.delete(id);
  }

  async getRobot(id: string): Promise<Robot | undefined> {
    return this.robots.get(id);
  }

  async getAllRobots(): Promise<Robot[]> {
    return Array.from(this.robots.values());
  }

  async createRobot(insertRobot: InsertRobot): Promise<Robot> {
    const id = randomUUID();
    const robot: Robot = { 
      ...insertRobot, 
      id,
      status: insertRobot.status || "idle",
      batteryLevel: insertRobot.batteryLevel ?? 100,
      currentTask: insertRobot.currentTask || null,
      location: insertRobot.location || null,
      lastMaintenance: insertRobot.lastMaintenance || null,
      nextMaintenance: insertRobot.nextMaintenance || null,
      plantHeight: insertRobot.plantHeight || null,
      leafColor: insertRobot.leafColor || null,
      leafCount: insertRobot.leafCount || null,
      basketFill: insertRobot.basketFill ?? 0,
      isActive: insertRobot.isActive ?? true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.robots.set(id, robot);
    return robot;
  }

  async updateRobot(id: string, data: Partial<InsertRobot>): Promise<Robot | undefined> {
    const robot = this.robots.get(id);
    if (!robot) return undefined;
    const updatedRobot = { ...robot, ...data, updatedAt: new Date() };
    this.robots.set(id, updatedRobot);
    return updatedRobot;
  }

  async deleteRobot(id: string): Promise<boolean> {
    return this.robots.delete(id);
  }

  async getSensorData(robotId: string, limit = 100): Promise<SensorData[]> {
    return Array.from(this.sensorData.values())
      .filter(data => data.robotId === robotId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0))
      .slice(0, limit);
  }

  async getLatestSensorData(): Promise<SensorData[]> {
    const latestByType = new Map<string, SensorData>();
    Array.from(this.sensorData.values())
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0))
      .forEach(data => {
        const key = `${data.robotId}-${data.sensorType}`;
        if (!latestByType.has(key)) {
          latestByType.set(key, data);
        }
      });
    return Array.from(latestByType.values());
  }

  async createSensorData(insertData: InsertSensorData): Promise<SensorData> {
    const id = randomUUID();
    const data: SensorData = { 
      ...insertData, 
      id,
      robotId: insertData.robotId || null,
      unit: insertData.unit || null,
      location: insertData.location || null,
      isNormal: insertData.isNormal ?? true,
      createdAt: new Date(),
    };
    this.sensorData.set(id, data);
    return data;
  }

  async getMaintenanceTask(id: string): Promise<MaintenanceTask | undefined> {
    return this.maintenanceTasks.get(id);
  }

  async getAllMaintenanceTasks(): Promise<MaintenanceTask[]> {
    return Array.from(this.maintenanceTasks.values());
  }

  async getMaintenanceTasksByTechnician(technicianId: string): Promise<MaintenanceTask[]> {
    return Array.from(this.maintenanceTasks.values())
      .filter(task => task.technicianId === technicianId);
  }

  async getMaintenanceTasksByRobot(robotId: string): Promise<MaintenanceTask[]> {
    return Array.from(this.maintenanceTasks.values())
      .filter(task => task.robotId === robotId);
  }

  async createMaintenanceTask(insertTask: InsertMaintenanceTask): Promise<MaintenanceTask> {
    const id = randomUUID();
    const task: MaintenanceTask = { 
      ...insertTask, 
      id,
      robotId: insertTask.robotId || null,
      technicianId: insertTask.technicianId || null,
      description: insertTask.description || null,
      status: insertTask.status || "scheduled",
      priority: insertTask.priority || "medium",
      scheduledDate: insertTask.scheduledDate || null,
      completedDate: insertTask.completedDate || null,
      notes: insertTask.notes || null,
      images: insertTask.images || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.maintenanceTasks.set(id, task);
    return task;
  }

  async updateMaintenanceTask(id: string, data: Partial<InsertMaintenanceTask>): Promise<MaintenanceTask | undefined> {
    const task = this.maintenanceTasks.get(id);
    if (!task) return undefined;
    const updatedTask = { ...task, ...data, updatedAt: new Date() };
    this.maintenanceTasks.set(id, updatedTask);
    return updatedTask;
  }

  async createActivityLog(insertLog: InsertActivityLog): Promise<ActivityLog> {
    const id = randomUUID();
    const log: ActivityLog = { 
      ...insertLog, 
      id,
      userId: insertLog.userId || null,
      entity: insertLog.entity || null,
      entityId: insertLog.entityId || null,
      details: insertLog.details || null,
      ipAddress: insertLog.ipAddress || null,
      userAgent: insertLog.userAgent || null,
      createdAt: new Date(),
    };
    this.activityLogs.set(id, log);
    return log;
  }

  async getActivityLogs(limit = 100): Promise<ActivityLog[]> {
    return Array.from(this.activityLogs.values())
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0))
      .slice(0, limit);
  }

  async getActivityLogsByUser(userId: string): Promise<ActivityLog[]> {
    return Array.from(this.activityLogs.values())
      .filter(log => log.userId === userId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getCartItems(userId: string): Promise<CartItem[]> {
    return Array.from(this.cartItems.values())
      .filter(item => item.userId === userId);
  }

  async addToCart(insertItem: InsertCartItem): Promise<CartItem> {
    const existing = Array.from(this.cartItems.values())
      .find(item => item.userId === insertItem.userId && item.productId === insertItem.productId);
    
    if (existing) {
      existing.quantity += insertItem.quantity || 1;
      this.cartItems.set(existing.id, existing);
      return existing;
    }

    const id = randomUUID();
    const item: CartItem = { 
      ...insertItem, 
      id,
      quantity: insertItem.quantity || 1,
      createdAt: new Date(),
    };
    this.cartItems.set(id, item);
    return item;
  }

  async updateCartItemQuantity(id: string, quantity: number): Promise<CartItem | undefined> {
    const item = this.cartItems.get(id);
    if (!item) return undefined;
    item.quantity = quantity;
    this.cartItems.set(id, item);
    return item;
  }

  async removeFromCart(id: string): Promise<boolean> {
    return this.cartItems.delete(id);
  }

  async clearCart(userId: string): Promise<void> {
    const items = await this.getCartItems(userId);
    items.forEach(item => this.cartItems.delete(item.id));
  }
}

export const storage = new MemStorage();
