import express, { Request, Response } from 'express';
import bodyParser from 'body-parser';
import { EnrichedTransaction } from 'helius-sdk';
import { MessageQueueSender, RAWTRANSACTIONQUEUE }  from 'shared';

const app = express();
const PORT: number = parseInt(process.env.PORT || '3000', 10);
app.use(bodyParser.json());

const startServer = async () => {
  try {
    // Initialize dependencies    
    const sender = new MessageQueueSender<EnrichedTransaction>(RAWTRANSACTIONQUEUE);

    // Set up webhook endpoint
    app.post('/', async (req: Request<any, any, EnrichedTransaction[]>, res: Response) => {
      
      const notifications: EnrichedTransaction[] = req.body;
      for (const event of notifications) {
        const eventTime = new Date(event.timestamp * 1000).toLocaleString();
        const currentTime = new Date().toLocaleString();

        console.log( `[${currentTime} (${eventTime})] :Event: Type=${event.type}, source=${event.source}, Signature=${event.signature.slice(0, 5)}`);
        await sender.send(event);
      }
      res.status(200).send('Notifications received');
    });

    app.listen(PORT, () => {
      console.log(`Webhook listener is running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to initialize server:', error);
    process.exit(1);
  }
};

startServer();
