import { Router } from 'express';
import {
  createCategoryHandler,
  createContentHandler,
  createPointHandler,
  createProductHandler,
  deleteCategoryHandler,
  deleteContentHandler,
  deletePointHandler,
  deleteProductHandler,
  getAdminOverviewHandler,
  listContentHandler,
  updateCategoryHandler,
  updateContentHandler,
  updateOrderStatusHandler,
  updatePointHandler,
  updateProductHandler,
  updateSettingsHandler,
  updateUserHandler,
} from '../controllers/adminController.ts';
import { requireAdmin } from '../middleware/auth.ts';

export const adminRouter = Router();

// Every admin route requires a verified Firebase token + admin role
adminRouter.use(requireAdmin);

adminRouter.get('/overview', getAdminOverviewHandler);

adminRouter.get('/content', listContentHandler);
adminRouter.post('/content', createContentHandler);
adminRouter.patch('/content/:id', updateContentHandler);
adminRouter.delete('/content/:id', deleteContentHandler);

adminRouter.post('/categories', createCategoryHandler);
adminRouter.patch('/categories/:id', updateCategoryHandler);
adminRouter.delete('/categories/:id', deleteCategoryHandler);

adminRouter.post('/products', createProductHandler);
adminRouter.patch('/products/:id', updateProductHandler);
adminRouter.delete('/products/:id', deleteProductHandler);

adminRouter.post('/points', createPointHandler);
adminRouter.patch('/points/:id', updatePointHandler);
adminRouter.delete('/points/:id', deletePointHandler);

adminRouter.patch('/orders/:id/status', updateOrderStatusHandler);
adminRouter.patch('/users/:id', updateUserHandler);
adminRouter.patch('/settings', updateSettingsHandler);
